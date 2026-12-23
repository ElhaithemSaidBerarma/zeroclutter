import { Link, router, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import i18n from 'i18next';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, ToastAndroid, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Image } from '@/components/Image';
import { DeckSkeleton, SwipeDeck, type SwipeDeckHandle, type SwipeDecision } from '@/components/SwipeDeck';
import { Text } from '@/components/Text';
import { getDecision, recordDecision, undoDecision } from '@/db/queries/decisions';
import { binCount } from '@/db/queries/decks';
import { upsertItem } from '@/db/queries/items';
import { isLeftHanded } from '@/db/queries/settings';
import { FileCard } from '@/components/swipe/FileCard';
import { VideoCard } from '@/components/swipe/VideoCard';
import { FILE_TYPES, createDeckLoader, isFilesDeck } from '@/services/decks';
import { hasAllFilesAccess, loadPreview } from '@/services/files';
import { getMediaAccess, type MediaItem } from '@/services/media';
import { saveSizes, sizeOf } from '@/services/sizeCache';
import { formatBytes, formatDate } from '@/utils/format';

/** Load the next page when fewer than this many cards are left. */
const PREFETCH_LEFT = 30;

type Status = 'loading' | 'ready' | 'error';

/** One swipe of this session, for undo. `previous` is the decision it replaced (Unsure deck), if any. */
type UndoEntry = {
  itemId: number;
  decision: SwipeDecision;
  previous: SwipeDecision | null;
};

// Port of swipe_photo and swipe_video (theme-1-original). Deck ids: see createDeckLoader in services/decks.
export default function SwipeScreen() {
  const { t } = useTranslation();
  const { deckId = 'all' } = useLocalSearchParams<{ deckId: string }>();
  const loader = useMemo(() => createDeckLoader(deckId), [deckId]);

  // Heavy cards (images, video player) appear only after the slide-in animation, so it stays smooth.
  const navigation = useNavigation();
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const done = () => setEntered(true);
    const fallback = setTimeout(done, 450);
    const unsubscribe = navigation.addListener('transitionEnd' as never, done);
    return () => {
      clearTimeout(fallback);
      unsubscribe();
    };
  }, [navigation]);

  const [photos, setPhotos] = useState<MediaItem[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [total, setTotal] = useState(0);
  const [reviewed, setReviewed] = useState(0);
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [muted, setMuted] = useState(true); // videos start muted; tapping a video card toggles sound
  const [firstCardMs, setFirstCardMs] = useState<number | null>(null);
  const [leftHanded] = useState(isLeftHanded);
  const [bin, setBin] = useState(binCount);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const deck = useRef<SwipeDeckHandle>(null);

  const busy = useRef(false);
  const decidedBefore = useRef(0);

  const loadMore = useCallback(async () => {
    if (!loader || busy.current || !loader.hasMore()) return;
    busy.current = true;
    try {
      const added = await loader.next();
      decidedBefore.current = loader.decidedBefore;
      setTotal(loader.total);
      setPhotos((list) => [...list, ...added]);
      setStatus('ready');
    } catch {
      setStatus('error');
    } finally {
      busy.current = false;
    }
  }, [loader]);

  useEffect(() => {
    const started = Date.now();
    let cancelled = false;
    (async () => {
      if (isFilesDeck(deckId)) {
        // Files need All files access; the explanation screen comes back here once it is on.
        if (!hasAllFilesAccess()) {
          router.replace({ pathname: '/files-access', params: { next: deckId } });
          return;
        }
      } else {
        const access = await getMediaAccess();
        if (cancelled) return;
        if (access === 'denied' || access === 'undetermined') {
          router.replace('/permission');
          return;
        }
      }
      if (!loader) {
        setStatus('error');
        return;
      }
      await loadMore();
      if (!cancelled) setFirstCardMs(Date.now() - started);
    })();
    return () => {
      cancelled = true;
      setTimeout(saveSizes, 800); // keep sizes read while swiping, after the back animation
    };
  }, [deckId, loader, loadMore]);

  // File previews (PDF page, APK icon, archive list) for the next cards, so they show at once.
  useEffect(() => {
    for (const item of photos.slice(reviewed, reviewed + 5))
      if (item.file) void loadPreview(item.platformId, item.file.ext);
  }, [photos, reviewed]);

  useEffect(() => {
    if (status === 'ready' && photos.length - reviewed < PREFETCH_LEFT) loadMore();
  }, [status, photos.length, reviewed, loadMore]);

  // Saved right away, so closing the app loses nothing. A delete only queues the photo in the bin.
  const onDecision = useCallback((photo: MediaItem, decision: SwipeDecision) => {
    const itemId = upsertItem(
      photo.file
        ? {
            // Files: the plain path is both the id and what the deleter needs.
            source: 'file',
            platformId: photo.platformId,
            path: photo.platformId,
            mime: photo.file.mime,
            sizeBytes: photo.file.size,
            sourceApp: photo.file.sourceApp,
            createdAt: new Date(photo.createdAt),
          }
        : {
            source: photo.kind,
            durationS: photo.durationS,
            platformId: photo.platformId,
            path: photo.uri,
            sizeBytes: sizeOf(photo),
            createdAt: new Date(photo.createdAt),
            width: photo.width,
            height: photo.height,
          },
    );
    const previous = getDecision(itemId);
    recordDecision(itemId, decision);
    setUndoStack((stack) => [...stack, { itemId, decision, previous }]);
    setBin(binCount());
    setReviewed((n) => n + 1);
  }, []);

  const undo = () => {
    const last = undoStack.at(-1);
    if (!last) return;
    if (last.previous) recordDecision(last.itemId, last.previous);
    else undoDecision(last.itemId);
    setUndoStack((stack) => stack.slice(0, -1));
    setBin(binCount());
    setReviewed((n) => n - 1);
    deck.current?.undo(last.decision);
  };

  const retry = () => {
    setStatus('loading');
    loadMore();
  };

  const position = Math.min(decidedBefore.current + reviewed + 1, Math.max(total, 1));
  const counter = `#${String(position).padStart(3, '0')} / ${total}`;

  return (
    <SafeAreaView className="flex-1 bg-background px-page-margin py-5">
      <View className="mb-4 flex-row items-center justify-between gap-2">
        <Pressable
          disabled={undoStack.length === 0}
          onPress={undo}
          accessibilityRole="button"
          accessibilityLabel={t('swipe.undo')}
          className={`h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm active:scale-95 ${
            undoStack.length === 0 ? 'opacity-40' : ''
          }`}>
          <Icon name="undo" color="on-surface" size={24} mirrorInRTL />
        </Pressable>
        <View className="rounded-full border border-outline-variant/60 bg-surface px-4 py-2 shadow-sm">
          <Text className="font-label text-label-lg text-on-surface">{counter}</Text>
        </View>
        <Link href={'/bin' as Href} asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('swipe.openBin', { count: bin })}
            className="relative h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm">
            <Icon name="delete" color="on-surface" size={24} />
            {bin > 0 && (
              <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-delete px-1">
                <Text className="font-label text-label-sm text-on-delete">{bin}</Text>
              </View>
            )}
          </Pressable>
        </Link>
      </View>

      {deckId.startsWith('files') && <FileTypeChips deckId={deckId} />}

      {__DEV__ && firstCardMs !== null && (
        <Text className="mb-2 text-center font-body text-body-md text-on-surface-variant">
          {t('dev.firstCard', { ms: firstCardMs })}
        </Text>
      )}

      {status === 'error' && (
        <View className="flex-1 items-center justify-center gap-4">
          <Text className="text-center font-title text-title-md text-on-background">{t('swipe.loadError')}</Text>
          <Button label={t('swipe.retry')} onPress={retry} />
        </View>
      )}

      {status !== 'error' && (
        <View className="relative flex-1">
          {status === 'ready' && entered && (
            <SwipeDeck
              ref={deck}
              items={photos}
              getKey={(p) => p.platformId}
              leftHanded={leftHanded}
              onDecision={onDecision}
              onTap={(item) =>
                item.kind === 'video' ? setMuted((m) => !m) : item.kind === 'photo' ? setPreview(item) : undefined
              }
              renderCard={(item, isTop) =>
                item.kind === 'file' ? (
                  <FileCard item={item} isTop={isTop} onOpenFailed={openFailed} />
                ) : item.kind === 'video' ? (
                  <VideoCard item={item} isTop={isTop} muted={muted} />
                ) : (
                  <PhotoCard photo={item} />
                )
              }
              empty={<DoneState />}
            />
          )}
          {/* The loading frame covers the deck and fades away. Fading the deck itself made every card
              see-through on Android, so the tags of the cards behind flashed through (owner, 2026-12-23). */}
          {!(status === 'ready' && entered) && (
            <Animated.View exiting={FadeOut.duration(200)} className="absolute inset-0 bg-background">
              <DeckSkeleton leftHanded={leftHanded} />
            </Animated.View>
          )}
        </View>
      )}

      <Preview photo={preview} onClose={() => setPreview(null)} />
    </SafeAreaView>
  );
}

const PhotoCard = memo(function PhotoCard({ photo }: { photo: MediaItem }) {
  const { t } = useTranslation();
  const size = useMemo(() => sizeOf(photo), [photo]);
  const date = formatDate(photo.createdAt);
  return (
    <View className="flex-1">
      <Image
        source={{ uri: photo.uri }}
        contentFit="cover"
        transition={0}
        accessibilityLabel={t('swipe.photoAlt', { date })}
        style={{ width: '100%', height: '100%' }}
      />
      <View className="absolute inset-x-4 top-4 flex-row items-center justify-between gap-2">
        <Chip label={date} />
        {size > 0 && <Chip label={formatBytes(size)} />}
      </View>
    </View>
  );
});

function Chip({ label }: { label: string }) {
  return (
    <View className="rounded-full bg-surface/90 px-3.5 py-1.5 shadow-sm">
      <Text className="font-label text-label-sm text-on-surface">{label}</Text>
    </View>
  );
}

function DoneState() {
  const { t } = useTranslation();
  return (
    <View className="w-full items-center gap-4 px-4">
      <View className="h-20 w-20 items-center justify-center rounded-full bg-primary-container">
        <Icon name="check_circle" color="on-primary-container" size={40} />
      </View>
      <Text className="text-center font-headline text-headline-md text-on-background">{t('swipe.doneTitle')}</Text>
      <Text className="text-center font-body text-body-lg text-on-surface-variant">{t('swipe.doneBody')}</Text>
      <Button label={t('swipe.back')} variant="secondary" onPress={() => router.back()} />
    </View>
  );
}

/** Tap on a card: the whole photo, uncropped. Tap anywhere to close. */
function Preview({ photo, onClose }: { photo: MediaItem | null; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Modal visible={photo !== null} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable accessibilityLabel={t('swipe.closePreview')} onPress={onClose} className="flex-1 bg-background">
        {photo && (
          <Image
            source={{ uri: photo.uri }}
            contentFit="contain"
            transition={0}
            style={{ width: '100%', height: '100%' }}
          />
        )}
        <View className="absolute right-5 top-12 h-12 w-12 items-center justify-center rounded-full bg-surface/90 shadow-sm">
          <Icon name="close" color="on-surface" size={24} />
        </View>
      </Pressable>
    </Modal>
  );
}

const openFailed = () => ToastAndroid.show(i18n.t('files.openFailed'), ToastAndroid.LONG);

/** All / PDF / APK / ZIP / DOC / Other. Each is its own deck id (files, files:pdf, ...). */
function FileTypeChips({ deckId }: { deckId: string }) {
  const { t } = useTranslation();
  const options = ['files', ...FILE_TYPES.map((type) => `files:${type}`)];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-page-margin mb-3 grow-0"
      contentContainerClassName="gap-2 px-page-margin">
      {options.map((id) => {
        const active = id === deckId;
        const label = id === 'files' ? t('files.all') : t(`files.${id.slice(6) as (typeof FILE_TYPES)[number]}`);
        return (
          <Pressable
            key={id}
            disabled={active}
            onPress={() => router.replace({ pathname: '/swipe/[deckId]', params: { deckId: id } })}
            className={`min-h-10 justify-center rounded-full border px-4 ${active ? 'border-primary bg-primary' : 'border-outline-variant/60 bg-surface'}`}>
            <Text className={`font-label text-label-lg ${active ? 'text-on-primary' : 'text-on-surface'}`}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
