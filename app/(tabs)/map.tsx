// Port of storage_map (theme-1-original), task 3.3. Android: folders from the native scanner as a
// treemap; tap a folder to zoom in, breadcrumb to go up, sheet with its biggest files + "Swipe this
// folder". The root also shows "Apps & system" (used space the scanner cannot see), so the map adds
// up to what the phone's own storage settings show.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Image } from '@/components/Image';
import { InfinityLoader } from '@/components/InfinityLoader';
import { Text } from '@/components/Text';
import { Treemap, type TreemapBlock } from '@/components/Treemap';
import { HOME_ROUTE } from '@/constants/routes';
import { extOf, fileTypeOf, folderDeckId, monthLabel } from '@/services/decks';
import { listFiles } from '@/services/files';
import { getMediaAccess, storageInfo } from '@/services/media';
import { sizeOf } from '@/services/sizeCache';
import {
  biggestItems,
  buildMediaTree,
  cachedMediaTree,
  MEDIA_ROOT,
  mediaTreeAge,
  type MediaNode,
} from '@/services/storageMapMedia';
import {
  cachedTree,
  canScan,
  findNode,
  lastScanAt,
  needsDeeperScan,
  scanFolder,
  storageRoot,
  subscribeScan,
  type FolderNode,
  type ScanState,
} from '@/services/storageMap';
import type { ColorToken } from '@/theme/tokens';
import { formatBytes, formatDate } from '@/utils/format';

import type { ScannedFile } from '../../modules/file-scanner';

const PALETTE: { color: ColorToken; text: ColorToken }[] = [
  { color: 'sky', text: 'on-sky' },
  { color: 'keep', text: 'on-keep' },
  { color: 'unsure', text: 'on-unsure' },
  { color: 'lavender', text: 'on-lavender' },
  { color: 'delete', text: 'on-delete' },
];
/** iPhone shows the photo library only (task 3.4). */
const IOS = Platform.OS === 'ios';
const APPS_ID = '#apps';
const HERE_ID = '#here';
const RESCAN_AFTER_MS = 24 * 3600_000;
const MAP_HEIGHT = 340;
/** Folders shown by name; smaller ones share one "Others" block (owner, 2026-12-23). */
const MAX_BLOCKS = 11;
const OTHERS_ID = '#others';

export default function MapScreen() {
  const { t } = useTranslation();
  const [tree, setTree] = useState<FolderNode | null>(() => (IOS ? cachedMediaTree() : cachedTree()));
  const [scan, setScan] = useState<ScanState>({ running: false, files: 0 });
  const [path, setPathState] = useState<string>(() => (IOS ? MEDIA_ROOT : storageRoot()));
  const [selected, setSelected] = useState<string | null>(null);
  const [showOthers, setShowOthers] = useState(false); // inside the "Others" block of the current folder
  const setPath = (next: string) => {
    setPathState(next);
    setShowOthers(false);
  };
  const [storage, setStorage] = useState(storageInfo);
  const [allowed, setAllowed] = useState(() => (IOS ? cachedMediaTree() !== null : canScan()));

  // Live progress; when a scan ends, read the new sizes.
  useEffect(
    () =>
      subscribeScan((next) => {
        setScan((prev) => {
          // Also when the fast first map (task 6.3) lands, while the exact scan keeps going.
          if ((prev.running && !next.running) || (next.quick && !prev.quick)) setTree(cachedTree());
          return next;
        });
      }),
    [],
  );

  useFocusEffect(
    useCallback(() => {
      if (IOS) {
        // iPhone (task 3.4): photo library only, rebuilt at most once an hour.
        let alive = true;
        getMediaAccess().then(async (access) => {
          const ok = access === 'all' || access === 'limited';
          if (!alive) return;
          setAllowed(ok);
          const age = mediaTreeAge();
          if (!ok || (age && Date.now() - age < 3600_000)) return;
          setScan({ running: true, files: 0 });
          const fresh = await buildMediaTree((done) => alive && setScan({ running: true, files: done }));
          if (alive) {
            setTree(fresh);
            setScan({ running: false, files: fresh.fileCount });
          }
        });
        return () => {
          alive = false;
        };
      }
      const ok = canScan();
      setAllowed(ok);
      setStorage(storageInfo());
      if (!ok) return;
      const last = lastScanAt();
      if (!last || Date.now() - last > RESCAN_AFTER_MS || !cachedTree()) void scanFolder();
    }, []),
  );

  const rebuildMedia = async () => {
    setScan({ running: true, files: 0 });
    const fresh = await buildMediaTree((done) => setScan({ running: true, files: done }));
    setTree(fresh);
    setScan({ running: false, files: fresh.fileCount });
  };

  const root = IOS ? MEDIA_ROOT : storageRoot();
  /** iPhone groups are keys (photos, 2026-12); folders show their real name. */
  const nameOf = useCallback(
    (node: { name: string }) =>
      !IOS
        ? node.name
        : /^\d{4}-\d{2}$/.test(node.name)
          ? monthLabel(node.name)
          : t(`map.ios.${node.name as 'photos' | 'videos' | 'screenshots'}`),
    [t],
  );
  const current = findNode(tree, path) ?? tree;
  const isRoot = !current || current.path === root;

  const blocks = useMemo<TreemapBlock[]>(() => {
    if (!current) return [];
    const folder = (child: FolderNode, i: number): TreemapBlock => ({
      id: child.path,
      label: nameOf(child),
      bytes: child.bytes,
      color: PALETTE[i % PALETTE.length].color,
      textColor: PALETTE[i % PALETTE.length].text,
    });
    if (showOthers) return current.children.slice(MAX_BLOCKS, MAX_BLOCKS + 60).map(folder);
    const rest = current.children.slice(MAX_BLOCKS);
    const list: TreemapBlock[] = current.children.slice(0, MAX_BLOCKS).map(folder);
    if (rest.length > 0)
      list.push({
        id: OTHERS_ID,
        label: t('map.others', { count: rest.length }),
        bytes: rest.reduce((sum, c) => sum + c.bytes, 0),
        color: 'surface-container',
        textColor: 'on-surface',
      });
    if (current.ownBytes > 0 && current.children.length > 0)
      list.push({
        id: HERE_ID,
        label: t('map.filesHere'),
        bytes: current.ownBytes,
        color: 'surface-container',
        textColor: 'on-surface',
      });
    if (isRoot && !IOS) {
      const apps = storage.used - current.bytes;
      if (apps > 0)
        list.push({
          id: APPS_ID,
          label: t('map.appsSystem'),
          bytes: apps,
          color: 'outline-variant',
          textColor: 'on-surface',
        });
    }
    return list;
  }, [current, isRoot, nameOf, showOthers, storage.used, t]);

  const open = async (block: TreemapBlock) => {
    if (block.id === OTHERS_ID) {
      setShowOthers(true);
      setSelected(null);
      return;
    }
    if (block.id === APPS_ID || block.id === HERE_ID) {
      setSelected(block.id);
      return;
    }
    const node = findNode(tree, block.id);
    if (!node) return;
    if (node.children.length > 0) {
      setPath(node.path);
      setSelected(null);
    } else if (!IOS && needsDeeperScan(node)) {
      setSelected(node.path);
      await scanFolder(node.path, 2);
      const fresh = cachedTree();
      setTree(fresh);
      const again = findNode(fresh, node.path);
      if (again && again.children.length > 0) {
        setPath(node.path);
        setSelected(null);
      }
    } else {
      setSelected(node.path);
    }
  };

  // Breadcrumb: Storage › folder › folder
  const crumbs = useMemo(() => {
    if (!current || isRoot) return [] as { path: string; name: string }[];
    const parts = current.path.slice(root.length + 1).split('/');
    return parts.map((name, i) => ({ name: nameOf({ name }), path: `${root}/${parts.slice(0, i + 1).join('/')}` }));
  }, [current, isRoot, nameOf, root]);

  const goUp = () => {
    if (showOthers) {
      setShowOthers(false);
      setSelected(null);
    } else if (isRoot) router.navigate(HOME_ROUTE);
    else {
      setPath(current!.path.slice(0, current!.path.lastIndexOf('/')) || root);
      setSelected(null);
    }
  };

  // Phone back button (owner, 2026-12-23): inside a folder or "Others" it goes up one level; at the top
  // of the map it goes to Home. The on-screen back arrow was removed.
  const goUpRef = useRef(goUp);
  useEffect(() => {
    goUpRef.current = goUp;
  });
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goUpRef.current();
        return true;
      });
      return () => sub.remove();
    }, []),
  );

  const sheetNode =
    selected && selected !== APPS_ID && selected !== HERE_ID ? findNode(tree, selected) : !isRoot ? current : null;
  const sheetSpecial = selected === APPS_ID || selected === HERE_ID ? selected : null;
  const usedShare = storage.total > 0 ? storage.used / storage.total : 0;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-4 pb-6 pt-6">
        <View className="gap-3 px-page-margin">
          <View className="flex-row items-center gap-3">
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              className="flex-1 font-headline text-headline-lg text-on-background">
              {t('map.title')}
            </Text>
          </View>

          {allowed && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-1.5">
              <View className="flex-row items-center gap-1.5 self-start rounded-full border border-outline-variant/60 bg-surface px-3.5 py-2 shadow-sm">
                <Pressable
                  onPress={() => {
                    setPath(root);
                    setSelected(null);
                  }}
                  className="min-h-6 justify-center">
                  <Text
                    className={`font-label text-label-sm ${isRoot ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                    {t('map.storage')}
                  </Text>
                </Pressable>
                {crumbs.map((c, i) => (
                  <View key={c.path} className="flex-row items-center gap-1.5">
                    <Icon name="chevron_right" color="on-surface-variant" size={16} mirrorInRTL />
                    <Pressable
                      onPress={() => {
                        setPath(c.path);
                        setSelected(null);
                      }}
                      className="min-h-6 justify-center">
                      <Text
                        className={`font-label text-label-sm ${i === crumbs.length - 1 && !showOthers ? 'text-on-surface' : 'text-primary'}`}>
                        {c.name}
                      </Text>
                    </Pressable>
                  </View>
                ))}
                {showOthers && (
                  <View className="flex-row items-center gap-1.5">
                    <Icon name="chevron_right" color="on-surface-variant" size={16} mirrorInRTL />
                    <Text className="font-label text-label-sm text-on-surface">{t('map.othersCrumb')}</Text>
                  </View>
                )}
              </View>
            </ScrollView>
          )}

          <View className="gap-1.5">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="flex-1 font-body text-body-md text-on-surface-variant">
                {t('map.usedOf', { used: formatBytes(storage.used), total: formatBytes(storage.total) })}
                {allowed && !scan.running && (IOS ? mediaTreeAge() : lastScanAt())
                  ? ` · ${scannedAgo(t, (IOS ? mediaTreeAge() : lastScanAt())!)}`
                  : ''}
                {allowed && scan.running && tree ? ` · ${t('map.updating')}` : ''}
              </Text>
              {allowed && !scan.running && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('map.rescan')}
                  onPress={() => (IOS ? void rebuildMedia() : void scanFolder())}
                  className="h-10 w-10 items-center justify-center rounded-full active:bg-surface-container">
                  <Icon name="refresh" color="on-surface-variant" size={20} />
                </Pressable>
              )}
            </View>
            <View className="h-2 w-full overflow-hidden rounded-full bg-surface-container">
              <View className="h-full rounded-full bg-keep" style={{ width: `${Math.round(usedShare * 100)}%` }} />
            </View>
          </View>
        </View>

        <View className="mx-page-margin rounded-xl border border-outline-variant/50 bg-surface p-3 shadow-md">
          {!allowed ? (
            <View style={{ minHeight: MAP_HEIGHT }} className="items-center justify-center gap-4 p-4">
              <View className="h-16 w-16 items-center justify-center rounded-full bg-unsure-container">
                <Icon name="grid_view" color="on-unsure-container" size={30} />
              </View>
              <Text className="text-center font-title text-title-md text-on-surface">{t('map.needAccess')}</Text>
              <Button label={t('map.allow')} onPress={() => router.push(IOS ? '/permission' : '/files-access')} />
            </View>
          ) : !tree ? (
            <View style={{ height: MAP_HEIGHT }} className="items-center justify-center gap-4">
              <InfinityLoader />
              <Text className="font-body text-body-md text-on-surface-variant">
                {t('map.scanning', { count: scan.files })}
              </Text>
              <Text className="px-4 text-center font-label text-label-sm text-on-surface-variant">
                {t('map.scanHint')}
              </Text>
            </View>
          ) : (
            <Treemap blocks={blocks} height={MAP_HEIGHT} selectedId={selected} onPress={(b) => void open(b)} />
          )}
        </View>

        {IOS && (
          <Text className="px-page-margin text-center font-label text-label-sm text-on-surface-variant">
            {t('map.iosNote')}
          </Text>
        )}

        {allowed && tree && (
          <Sheet
            node={sheetNode}
            special={sheetSpecial}
            appsBytes={storage.used - (tree?.bytes ?? 0)}
            hereBytes={current?.ownBytes ?? 0}
            nameOf={nameOf}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function scannedAgo(t: ReturnType<typeof useTranslation>['t'], at: number) {
  const minutes = Math.max(0, Math.round((Date.now() - at) / 60_000));
  if (minutes < 1) return t('map.scannedNow');
  if (minutes < 60) return t('map.scannedMinutes', { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t('map.scannedHours', { count: hours });
  return t('map.scannedDays', { count: Math.round(hours / 24) });
}

/** Bottom sheet: chosen folder's biggest files and "Swipe this folder". */
function Sheet({
  node,
  special,
  appsBytes,
  hereBytes,
  nameOf,
}: {
  node: FolderNode | null;
  special: string | null;
  appsBytes: number;
  hereBytes: number;
  nameOf: (node: { name: string }) => string;
}) {
  const { t } = useTranslation();
  const [files, setFiles] = useState<RowFile[] | null>(null);
  const nodePath = node?.path;

  useEffect(() => {
    setFiles(null);
    if (!nodePath) return;
    let alive = true;
    if (IOS && node) {
      // iPhone: the node carries its photos/videos; thumbnails come from the library.
      setFiles(
        biggestItems(node as MediaNode).map((item) => ({
          name: formatDate(item.createdAt),
          path: item.platformId,
          size: sizeOf(item),
          thumb: item.uri,
          video: item.kind === 'video',
        })),
      );
    } else listFiles([nodePath], { limit: 4 }).then((r) => alive && setFiles(r.files));
    return () => {
      alive = false;
    };
  }, [nodePath]);

  const title =
    special === APPS_ID
      ? `${t('map.appsSystem')} · ${formatBytes(appsBytes)}`
      : special === HERE_ID
        ? `${t('map.filesHere')} · ${formatBytes(hereBytes)}`
        : node
          ? `${nameOf(node)} · ${formatBytes(node.bytes)}`
          : null;

  return (
    <View className="mt-2 gap-3 rounded-t-xl border-t border-outline-variant/50 bg-surface px-page-margin pb-5 pt-3 shadow-lg">
      <View className="items-center">
        <View className="h-1 w-10 rounded-full bg-outline-variant" />
      </View>
      {!title ? (
        <Text className="py-3 text-center font-body text-body-md text-on-surface-variant">{t('map.tapHint')}</Text>
      ) : (
        <>
          <View className="flex-row items-baseline justify-between gap-2">
            <Text numberOfLines={1} className="flex-1 font-title text-title-lg text-on-surface">
              {title}
            </Text>
            {node && !special && (
              <Text className="font-label text-label-sm text-on-surface-variant">{t('map.biggest')}</Text>
            )}
          </View>
          {special === APPS_ID && (
            <Text className="font-body text-body-md text-on-surface-variant">{t('map.appsBody')}</Text>
          )}
          {special === HERE_ID && (
            <Text className="font-body text-body-md text-on-surface-variant">{t('map.hereBody')}</Text>
          )}
          {node && !special && (
            <>
              <View>
                {files === null ? (
                  <Text className="py-3 font-body text-body-md text-on-surface-variant">{t('decks.counting')}</Text>
                ) : files.length === 0 ? (
                  <Text className="py-3 font-body text-body-md text-on-surface-variant">{t('files.noFiles')}</Text>
                ) : (
                  files.map((f, i) => <FileRow key={f.path} file={f} last={i === files.length - 1} />)
                )}
              </View>
              {(!IOS || (node as MediaNode).deckId) && (
                <Button
                  label={t('map.swipeFolder')}
                  onPress={() =>
                    router.push({
                      pathname: '/swipe/[deckId]',
                      params: { deckId: IOS ? (node as MediaNode).deckId! : folderDeckId(node.path) },
                    })
                  }
                />
              )}
            </>
          )}
        </>
      )}
    </View>
  );
}

const ROW_ICON: Record<string, { icon: IconName; color: ColorToken }> = {
  pdf: { icon: 'picture_as_pdf', color: 'delete' },
  apk: { icon: 'android', color: 'keep' },
  zip: { icon: 'folder_zip', color: 'unsure' },
  doc: { icon: 'description', color: 'primary' },
  audio: { icon: 'music_note', color: 'primary' },
  other: { icon: 'insert_drive_file', color: 'on-surface-variant' },
};
const IMAGE_ROW = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'bmp']);
const VIDEO_ROW = new Set(['mp4', 'mkv', 'mov', '3gp', 'webm', 'avi', 'm4v']);

type RowFile = Pick<ScannedFile, 'name' | 'path' | 'size'> & { thumb?: string; video?: boolean };

function FileRow({ file, last }: { file: RowFile; last: boolean }) {
  const ext = extOf(file.name);
  const style =
    file.video || VIDEO_ROW.has(ext)
      ? { icon: 'videocam' as IconName, color: 'sky' as ColorToken }
      : ROW_ICON[fileTypeOf(ext)];
  return (
    <View
      className={`flex-row items-center justify-between gap-3 py-2.5 ${last ? '' : 'border-b border-outline-variant/50'}`}>
      <View className="flex-1 flex-row items-center gap-3">
        {file.thumb || IMAGE_ROW.has(ext) ? (
          <Image
            source={{ uri: file.thumb ?? `file://${file.path}` }}
            contentFit="cover"
            style={{ width: 40, height: 40, borderRadius: 8 }}
          />
        ) : (
          <View className="h-10 w-10 items-center justify-center rounded-sm bg-surface-container">
            <Icon name={style.icon} color={style.color} size={20} />
          </View>
        )}
        <Text numberOfLines={1} className="flex-1 font-body text-body-md text-on-surface">
          {file.name}
        </Text>
      </View>
      <Text className="font-label text-label-sm text-on-surface-variant">{formatBytes(file.size)}</Text>
    </View>
  );
}
