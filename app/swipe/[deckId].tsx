import { Link, router, useLocalSearchParams, type Href } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Image } from '@/components/Image';
import { SwipeDeck, type SwipeDeckHandle, type SwipeDecision } from '@/components/SwipeDeck';
import { Text } from '@/components/Text';
import { getDecision, recordDecision, undoDecision } from '@/db/queries/decisions';
import { binCount, countDecidedInRange, decidedPlatformIds, unsureItems } from '@/db/queries/decks';
import { upsertItem } from '@/db/queries/items';
import { isLeftHanded } from '@/db/queries/settings';
import { VideoCard } from '@/components/swipe/VideoCard';
import { fileSize, getMediaAccess, loadMediaPage, parseDeck, type MediaItem } from '@/services/media';
import { useTheme } from '@/theme/ThemeProvider';
import { formatBytes, formatDate } from '@/utils/format';

/** Load the next page when fewer than this many cards are left. */
const PREFETCH_LEFT = 30;

type Status = 'loading' | 'ready' | 'error';

/** One swipe of this session, for undo. `previous` is the decision it replaced (Unsure deck), if any. */
type UndoEntry = { itemId: number; decision: SwipeDecision; previous: SwipeDecision | null };

// Port of swipe_photo and swipe_video (theme-1-original). Deck ids: see parseDeck in services/media.
export default function SwipeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { deckId = 'all' } = useLocalSearchParams<{ deckId: string }>();
  const spec = useMemo(() => parseDeck(deckId), [deckId]);
  const isUnsureDeck = spec?.kind === 'unsure';
  const range = spec && spec.kind !== 'unsure' ? spec.range : null;
  const kind = spec && spec.kind !== 'unsure' ? spec.kind : 'photo';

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

  const paging = useRef({ after: undefined as string | undefined, hasNext: true, busy: false });
  const decided = useRef<Set<string>>(new Set());
  const decidedBefore = useRef(0);

  const loadMore = useCallback(async () => {
    const p = paging.current;
    if (!range || p.busy || !p.hasNext) return;
    p.busy = true;
    try {
      // Keep paging while a whole page was already decided, so the deck never looks empty by mistake.
      let added: MediaItem[] = [];
      while (added.length === 0 && p.hasNext) {
        const page = await loadMediaPage(kind, range, p.after);
        p.after = page.endCursor;
        p.hasNext = page.hasNextPage;
        setTotal(page.totalCount);
        added = page.items.filter((photo) => !decided.current.has(photo.platformId));
      }
      setPhotos((list) => [...list, ...added]);
      setStatus('ready');
    } catch {
      setStatus('error');
    } finally {
      p.busy = false;
    }
  }, [range, kind]);

  useEffect(() => {
    const started = Date.now();
    let cancelled = false;
    (async () => {
      const access = await getMediaAccess();
      if (cancelled) return;
      if (access === 'denied' || access === 'undetermined') {
        router.replace('/permission');
        return;
      }
      if (isUnsureDeck) {
        const list = unsureItems();
        paging.current.hasNext = false;
        setPhotos(list);
        setTotal(list.length);
        setStatus('ready');
      } else {
        if (range) {
          decided.current = decidedPlatformIds(kind);
          decidedBefore.current = countDecidedInRange(kind, range);
        }
        await loadMore();
      }
      if (!cancelled) setFirstCardMs(Date.now() - started);
    })();
    return () => {
      cancelled = true;
    };
  }, [range, kind, loadMore, isUnsureDeck]);

  useEffect(() => {
    if (status === 'ready' && photos.length - reviewed < PREFETCH_LEFT) loadMore();
  }, [status, photos.length, reviewed, loadMore]);

  // Saved right away, so closing the app loses nothing. A delete only queues the photo in the bin.
  const onDecision = useCallback((photo: MediaItem, decision: SwipeDecision) => {
    const itemId = upsertItem({
      source: photo.kind,
      durationS: photo.durationS,
      platformId: photo.platformId,
      path: photo.uri,
      sizeBytes: fileSize(photo.uri) ?? 0,
      createdAt: new Date(photo.createdAt),
      width: photo.width,
      height: photo.height,
    });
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

      {__DEV__ && firstCardMs !== null && (
        <Text className="mb-2 text-center font-body text-body-md text-on-surface-variant">
          {t('dev.firstCard', { ms: firstCardMs })}
        </Text>
      )}

      {status === 'loading' && (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      {status === 'error' && (
        <View className="flex-1 items-center justify-center gap-4">
          <Text className="text-center font-title text-title-md text-on-background">{t('swipe.loadError')}</Text>
          <Button label={t('swipe.retry')} onPress={retry} />
        </View>
      )}

      {status === 'ready' && (
        <SwipeDeck
          ref={deck}
          items={photos}
          getKey={(p) => p.platformId}
          leftHanded={leftHanded}
          onDecision={onDecision}
          onTap={(item) => (item.kind === 'video' ? setMuted((m) => !m) : setPreview(item))}
          renderCard={(item, isTop) =>
            item.kind === 'video' ? <VideoCard item={item} isTop={isTop} muted={muted} /> : <PhotoCard photo={item} />
          }
          empty={<DoneState />}
        />
      )}

      <Preview photo={preview} onClose={() => setPreview(null)} />
    </SafeAreaView>
  );
}

const PhotoCard = memo(function PhotoCard({ photo }: { photo: MediaItem }) {
  const { t } = useTranslation();
  const size = useMemo(() => fileSize(photo.uri), [photo.uri]);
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
        {size !== null && <Chip label={formatBytes(size)} />}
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
          <Image source={{ uri: photo.uri }} contentFit="contain" transition={0} style={{ width: '100%', height: '100%' }} />
        )}
        <View className="absolute right-5 top-12 h-12 w-12 items-center justify-center rounded-full bg-surface/90 shadow-sm">
          <Icon name="close" color="on-surface" size={24} />
        </View>
      </Pressable>
    </Modal>
  );
}
