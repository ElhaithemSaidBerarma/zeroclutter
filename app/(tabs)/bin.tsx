import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import i18n from 'i18next';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { Image } from '@/components/Image';
import { Text } from '@/components/Text';
import { getBinItems, markDeleted, restoreFromBin, type BinItem } from '@/db/queries/bin';
import { isSkipTrash } from '@/db/queries/settings';
import { deletesLeftToday, recordDeletes } from '@/services/pro';
import { extOf, fileTypeOf } from '@/services/decks';
import { trashItems, type DeleteResult } from '@/services/deleter';
import { cachedPreview, loadPreview, type FilePreview } from '@/services/files';
import { formatBytes } from '@/utils/format';

/** Sizes above this get the red chip, like the 486 MB video in the design. */
const BIG_BYTES = 100 * 1024 * 1024;

type Notice = Exclude<DeleteResult, 'deleted'> | null;

// Port of review_bin (theme-1-original). The 5-tab bar comes from the tabs layout.
export default function BinScreen() {
  const { t } = useTranslation();
  const [binItems, setBinItems] = useState<BinItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [skipTrash, setSkipTrashState] = useState(isSkipTrash);
  const [left, setLeft] = useState(deletesLeftToday); // free plan: 150 a day (task 4.1)
  const [notice, setNotice] = useState<Notice>(null);

  const reload = useCallback(() => setBinItems(getBinItems()), []);
  useFocusEffect(
    useCallback(() => {
      reload();
      setNotice(null);
      setSkipTrashState(isSkipTrash());
      setLeft(deletesLeftToday());
    }, [reload]),
  );

  const totalBytes = binItems.reduce((sum, i) => sum + i.sizeBytes, 0);

  const restore = (item: BinItem) => {
    restoreFromBin(item.id);
    reload();
  };

  const deleteAll = async () => {
    if (left <= 0) {
      router.push({ pathname: '/paywall', params: { reason: 'limit' } });
      return;
    }
    // Over today's limit: the biggest items go first, the rest stay in the Bin for tomorrow.
    const batch =
      left >= binItems.length ? binItems : [...binItems].sort((a, b) => b.sizeBytes - a.sizeBytes).slice(0, left);
    // Files may not have a system dialog (APK, PDF...), so the app asks itself.
    const fileCount = batch.filter((i) => i.source === 'file').length;
    if (fileCount > 0 && !(await confirmFiles(fileCount, skipTrash))) return;
    setBusy(true);
    setNotice(null);
    const { result, removed } = await trashItems(batch);
    setBusy(false);
    if (result !== 'deleted') {
      setNotice(result); // cancelled / failed / needsUpdate: everything stays in the bin
      return;
    }
    markDeleted(removed); // anything not removed stays in the bin
    recordDeletes(removed.length);
    const count = (source: BinItem['source']) => removed.filter((i) => i.source === source).length;
    const bytes = removed.reduce((sum, i) => sum + i.sizeBytes, 0);
    router.push({
      pathname: '/success',
      params: { bytes, photos: count('photo'), videos: count('video'), files: count('file') },
    });
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <View className="flex-row items-center justify-between gap-2 px-page-margin pb-5 pt-6">
        <View className="flex-1 gap-0.5">
          <Text className="font-headline text-headline-lg text-on-background">{t('bin.title')}</Text>
          {binItems.length > 0 && (
            <Text className="font-title text-title-md text-primary">
              {t('bin.willFree', { size: formatBytes(totalBytes) })}
            </Text>
          )}
        </View>
        {binItems.length > 0 && (
          <View className="rounded-full border border-outline-variant bg-surface px-3.5 py-1.5">
            <Text className="font-label text-label-sm text-on-surface-variant">{t('bin.tapToRestore')}</Text>
          </View>
        )}
      </View>

      {binItems.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-3 px-page-margin">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-surface-container">
            <Icon name="delete" color="on-surface-variant" size={36} />
          </View>
          <Text className="text-center font-headline text-headline-md text-on-background">{t('bin.emptyTitle')}</Text>
          <Text className="text-center font-body text-body-lg text-on-surface-variant">{t('bin.emptyBody')}</Text>
        </View>
      ) : (
        <FlatList
          data={binItems}
          keyExtractor={(item) => String(item.id)}
          numColumns={3}
          className="flex-1"
          contentContainerClassName="gap-2.5 px-page-margin pb-4"
          columnWrapperClassName="gap-2.5"
          renderItem={({ item }) => <Thumb item={item} onPress={() => restore(item)} />}
        />
      )}

      {binItems.length > 0 && (
        <View className="items-center gap-2 border-t border-outline-variant/60 bg-background/95 px-page-margin py-3">
          {notice && <Text className="text-center font-body text-body-md text-delete">{t(`bin.${notice}`)}</Text>}
          {/* "Skip the trash" (task 3.5) changes the wording: nothing can be restored then. */}
          <DeleteButton
            label={
              left <= 0
                ? t('paywall.dailyLimit')
                : left < binItems.length
                  ? t('paywall.deleteLeft', { count: left })
                  : t(skipTrash ? 'bin.deleteForGoodCount' : 'bin.deleteCount', { count: binItems.length })
            }
            disabled={busy}
            onPress={deleteAll}
          />
          <Text className="text-center font-body text-body-md text-on-surface-variant">
            {t(skipTrash ? 'bin.skipTrashNote' : 'bin.trashNote')}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

function Thumb({ item, onPress }: { item: BinItem; onPress: () => void }) {
  const { t } = useTranslation();
  const big = item.sizeBytes >= BIG_BYTES;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('bin.restoreA11y')}
      onPress={onPress}
      className="aspect-square overflow-hidden rounded-lg border border-outline-variant/50 bg-surface shadow-sm active:opacity-80"
      style={{ width: '31.5%' }}>
      {item.source === 'file' ? (
        <FileTile path={item.path ?? ''} />
      ) : (
        item.path && (
          <Image
            source={{ uri: item.path }}
            contentFit="cover"
            transition={0}
            style={{ width: '100%', height: '100%' }}
          />
        )
      )}
      <View className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-delete shadow-sm">
        <Icon name="close" color="on-delete" size={14} />
      </View>
      {item.sizeBytes > 0 && (
        <View
          className={`absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 ${big ? 'bg-delete' : 'bg-on-surface/80'}`}>
          <Text className={`font-label text-label-sm ${big ? 'text-on-delete' : 'text-surface'}`}>
            {formatBytes(item.sizeBytes)}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/** Destructive pill from the design (bg-delete). */
function DeleteButton({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 w-full flex-row items-center justify-center gap-2 rounded-full bg-delete px-6 py-3.5 shadow-md active:scale-95 ${
        disabled ? 'opacity-60' : ''
      }`}>
      <Icon name="delete_forever" color="on-delete" size={22} />
      <Text className="font-label text-label-lg text-on-delete">{label}</Text>
    </Pressable>
  );
}

/** Files in the bin: PDF page or APK icon when there is a preview, else type icon; name below. */
function FileTile({ path }: { path: string }) {
  const name = path.slice(path.lastIndexOf('/') + 1);
  const ext = extOf(name);
  const type = fileTypeOf(ext);
  const [preview, setPreview] = useState<FilePreview | null | undefined>(() => cachedPreview(path));
  useEffect(() => {
    if (preview !== undefined) return;
    let alive = true;
    loadPreview(path, ext).then((r) => alive && setPreview(r));
    return () => {
      alive = false;
    };
  }, [preview, path, ext]);

  if (preview?.kind === 'pdf') {
    return (
      <Image
        source={{ uri: preview.uri }}
        contentFit="cover"
        contentPosition="top"
        transition={0}
        style={{ width: '100%', height: '100%' }}
      />
    );
  }
  const icon = (
    {
      pdf: 'picture_as_pdf',
      apk: 'android',
      zip: 'folder_zip',
      doc: 'description',
      audio: 'music_note',
      other: 'insert_drive_file',
    } as const
  )[type];
  return (
    <View className="flex-1 items-center justify-center gap-1 bg-surface-container px-2">
      {preview?.kind === 'apk' ? (
        <Image
          source={{ uri: preview.icon }}
          contentFit="contain"
          transition={0}
          style={{ width: 44, height: 44, borderRadius: 10 }}
        />
      ) : (
        <Icon name={icon} color="on-surface-variant" size={36} />
      )}
      <Text numberOfLines={1} className="font-label text-label-sm text-on-surface-variant">
        {preview?.kind === 'apk' ? preview.label : name}
      </Text>
    </View>
  );
}

function confirmFiles(count: number, skipTrash: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      i18n.t('bin.confirmFilesTitle', { count }),
      i18n.t(skipTrash ? 'bin.confirmFilesForGood' : 'bin.confirmFilesBody'),
      [
        { text: i18n.t('bin.confirmCancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: i18n.t('bin.confirmDelete'), style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
