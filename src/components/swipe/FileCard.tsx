// Port of swipe_file (theme-1-original): preview area, name + size, source chip, "untouched" age, Open.
import { memo, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Image } from '@/components/Image';
import { Text } from '@/components/Text';
import { AudioPreview, audioSupported } from '@/components/swipe/AudioPreview';
import { fileTypeOf, type FileType } from '@/services/decks';
import { cachedPreview, loadPreview, openFile, type FilePreview } from '@/services/files';
import type { MediaItem } from '@/services/media';
import { formatBytes } from '@/utils/format';

const TYPE_STYLE: Record<
  FileType,
  {
    icon: IconName;
    pill: string;
    pillText: 'on-delete' | 'on-keep' | 'on-unsure' | 'on-primary' | 'on-primary-container' | 'on-surface';
  }
> = {
  pdf: { icon: 'picture_as_pdf', pill: 'bg-delete', pillText: 'on-delete' },
  apk: { icon: 'android', pill: 'bg-keep', pillText: 'on-keep' },
  zip: { icon: 'folder_zip', pill: 'bg-unsure', pillText: 'on-unsure' },
  doc: { icon: 'description', pill: 'bg-primary', pillText: 'on-primary' },
  audio: { icon: 'music_note', pill: 'bg-primary-container', pillText: 'on-primary-container' },
  other: { icon: 'insert_drive_file', pill: 'bg-outline-variant', pillText: 'on-surface' },
};

const SOURCE_ICON: Record<string, IconName> = {
  WhatsApp: 'chat',
  Telegram: 'send',
  Download: 'download',
  Documents: 'description',
};

/** "untouched 8 months" style age, from the file's last change. */
function useAge(modified: number) {
  const { t } = useTranslation();
  const days = Math.max(0, Math.floor((Date.now() - modified) / 86_400_000));
  if (days >= 365) return t('files.untouchedYears', { count: Math.floor(days / 365) });
  if (days >= 30) return t('files.untouchedMonths', { count: Math.floor(days / 30) });
  return t('files.untouchedDays', { count: days });
}

type Props = { item: MediaItem; isTop: boolean; onOpenFailed: () => void };

export const FileCard = memo(function FileCard({ item, isTop, onOpenFailed }: Props) {
  const { t } = useTranslation();
  const file = item.file!;
  const type = fileTypeOf(file.ext);
  const voiceNote = type === 'audio' && /voice notes|recordings/i.test(item.platformId);
  const style = voiceNote ? { ...TYPE_STYLE.audio, icon: 'mic' as IconName } : TYPE_STYLE[type];
  const age = useAge(item.createdAt);
  const path = item.platformId;

  return (
    <View className="flex-1 gap-5 rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-xl">
      <View className="flex-1 overflow-hidden rounded-lg border border-outline-variant/60 bg-surface-container p-5">
        {/* Previews are cached and made ahead (see the swipe screen), so cards behind show them too. */}
        <Preview type={type} path={path} uri={item.uri} ext={file.ext} style={style} isTop={isTop} />
      </View>

      <View className="gap-2">
        <View className="flex-row items-start justify-between gap-2">
          <Text numberOfLines={2} className="flex-1 font-title text-title-lg text-on-surface">
            {file.name}
          </Text>
          <View
            className={`shrink-0 rounded-full px-3 py-1 ${file.size >= 100 * 1024 * 1024 ? 'bg-delete' : 'bg-surface-container'}`}>
            <Text
              className={`font-label text-label-sm ${file.size >= 100 * 1024 * 1024 ? 'text-on-delete' : 'text-on-surface'}`}>
              {formatBytes(file.size)}
            </Text>
          </View>
        </View>
        <View className="flex-row flex-wrap items-center gap-2">
          {!!file.sourceApp && (
            <View className="flex-row items-center gap-1 rounded-full bg-primary-container px-3 py-1">
              <Icon name={SOURCE_ICON[file.sourceApp] ?? 'folder'} color="on-primary-container" size={16} />
              <Text className="font-label text-label-sm text-on-primary-container">
                {t('files.from', { app: file.sourceApp })}
              </Text>
            </View>
          )}
          <Text className="font-body text-body-md text-on-surface-variant">{age}</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => openFile(path, file.mime).then((ok) => !ok && onOpenFailed())}
        className="min-h-12 flex-row items-center justify-center gap-2 rounded-full bg-surface-container px-5 py-3 active:scale-95">
        <Icon name="visibility" color="on-surface" size={20} />
        <Text className="font-label text-label-lg text-on-surface">{t('files.open')}</Text>
      </Pressable>
    </View>
  );
});

type Style = (typeof TYPE_STYLE)[FileType];

function TypePill({ ext, style }: { ext: string; style: Style }) {
  return (
    <View className={`self-start rounded-full px-3 py-1 ${style.pill}`}>
      <Text className={`font-label text-label-sm uppercase text-${style.pillText}`}>{ext || '?'}</Text>
    </View>
  );
}

function IconPreview({ ext, style }: { ext: string; style: Style }) {
  return (
    <View className="flex-1 justify-between">
      <TypePill ext={ext} style={style} />
      <View className="items-center">
        <Icon name={style.icon} color="on-surface-variant" size={96} />
      </View>
      <View />
    </View>
  );
}

/** What the file looks like: PDF page, APK icon, archive contents, text lines, audio player, else the icon. */
function Preview({
  type,
  path,
  uri,
  ext,
  style,
  isTop,
}: {
  type: FileType;
  path: string;
  uri: string;
  ext: string;
  style: Style;
  isTop: boolean;
}) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState<FilePreview | null | undefined>(() => cachedPreview(path));

  useEffect(() => {
    if (preview !== undefined) return;
    let alive = true;
    loadPreview(path, ext).then((r) => alive && setPreview(r));
    return () => {
      alive = false;
    };
  }, [preview, path, ext]);

  const pdf = preview?.kind === 'pdf' ? preview : null;
  const apk = preview?.kind === 'apk' ? preview : null;
  const zip = preview?.kind === 'archive' ? preview : null;
  const text = preview?.kind === 'text' ? preview.text : null;

  if (preview?.kind === 'image') {
    return (
      <View className="-m-5 flex-1">
        <Image source={{ uri: preview.uri }} contentFit="cover" style={{ flex: 1 }} />
        <View className="absolute left-5 top-5">
          <TypePill ext={ext} style={style} />
        </View>
      </View>
    );
  }

  if (pdf) {
    return (
      <View className="-m-5 flex-1">
        <Image source={{ uri: pdf.uri }} contentFit="cover" contentPosition="top" style={{ flex: 1 }} />
        <View className="absolute left-5 right-5 top-5 flex-row items-center justify-between">
          <TypePill ext={ext} style={style} />
          {pdf.pages > 0 && (
            <View className="rounded-full bg-surface/90 px-2.5 py-0.5">
              <Text className="font-label text-label-sm text-on-surface-variant">
                {t('files.pages', { count: pdf.pages })}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  }

  if (apk) {
    return (
      <View className="flex-1 justify-between">
        <TypePill ext={ext} style={style} />
        <View className="items-center gap-3">
          <Image source={{ uri: apk.icon }} contentFit="contain" style={{ width: 96, height: 96, borderRadius: 22 }} />
          <View className="items-center gap-0.5">
            <Text numberOfLines={1} className="font-title text-title-lg text-on-surface">
              {apk.label}
            </Text>
            {!!apk.version && (
              <Text className="font-body text-body-md text-on-surface-variant">
                {t('files.version', { version: apk.version })}
              </Text>
            )}
          </View>
          {apk.installed && (
            <View className="flex-row items-center gap-1 rounded-full bg-keep px-3 py-1">
              <Icon name="check_circle" color="on-keep" size={16} />
              <Text className="font-label text-label-sm text-on-keep">{t('files.installed')}</Text>
            </View>
          )}
        </View>
        <View />
      </View>
    );
  }

  if (zip) {
    return (
      <View className="flex-1 gap-3">
        <View className="flex-row items-center justify-between">
          <TypePill ext={ext} style={style} />
          <Text className="font-label text-label-sm text-on-surface-variant">
            {t('files.zipCount', { count: zip.count })}
          </Text>
        </View>
        <View className="flex-1 justify-center gap-2">
          {zip.names.map((name, i) => (
            <View key={`${name}-${i}`} className="flex-row items-center gap-2 rounded-md bg-surface px-3 py-2">
              <Icon name="insert_drive_file" color="on-surface-variant" size={16} />
              <Text numberOfLines={1} className="flex-1 font-body text-body-md text-on-surface">
                {name}
              </Text>
            </View>
          ))}
          {zip.count > zip.names.length && (
            <Text className="text-center font-label text-label-sm text-on-surface-variant">
              {t('files.zipMore', { count: zip.count - zip.names.length })}
            </Text>
          )}
        </View>
      </View>
    );
  }

  if (text) {
    return (
      <View className="flex-1 gap-3">
        <TypePill ext={ext} style={style} />
        <View className="flex-1 overflow-hidden rounded-md bg-surface p-3">
          <Text className="font-body text-body-md text-on-surface-variant">{text}</Text>
        </View>
      </View>
    );
  }

  if (type === 'audio' && audioSupported && isTop) {
    return (
      <View className="flex-1 justify-between">
        <TypePill ext={ext} style={style} />
        <View className="items-center">
          <Icon name={style.icon} color="on-surface-variant" size={72} />
        </View>
        <AudioPreview uri={uri} />
      </View>
    );
  }

  return <IconPreview ext={ext} style={style} />;
}
