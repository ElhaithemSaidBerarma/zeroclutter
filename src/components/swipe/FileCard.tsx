// Port of swipe_file (theme-1-original): preview area, name + size, source chip, "untouched" age, Open.
import { memo, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Image } from '@/components/Image';
import { Text } from '@/components/Text';
import { fileTypeOf, type FileType } from '@/services/decks';
import { openFile, pdfThumbnail } from '@/services/files';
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
  other: { icon: 'insert_drive_file', pill: 'bg-surface-container-high', pillText: 'on-surface' },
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

  // PDF first page (needs the next native build; until then the big icon shows).
  const [thumb, setThumb] = useState<{ uri: string; pages: number } | null>(null);
  useEffect(() => {
    if (type !== 'pdf' || !isTop) return;
    let alive = true;
    pdfThumbnail(path).then((result) => alive && setThumb(result));
    return () => {
      alive = false;
    };
  }, [type, isTop, path]);

  return (
    <View className="flex-1 gap-5 rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-xl">
      <View className="flex-1 justify-between overflow-hidden rounded-lg border border-outline-variant/60 bg-surface-container p-5">
        {thumb && (
          <Image
            source={{ uri: thumb.uri }}
            contentFit="cover"
            contentPosition="top"
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
        )}
        <View className="flex-row items-center justify-between">
          <View className={`rounded-full px-3 py-1 ${style.pill}`}>
            <Text className={`font-label text-label-sm uppercase text-${style.pillText}`}>{file.ext || '?'}</Text>
          </View>
          {thumb && thumb.pages > 0 && (
            <View className="rounded-full bg-surface/90 px-2.5 py-0.5">
              <Text className="font-label text-label-sm text-on-surface-variant">
                {t('files.pages', { count: thumb.pages })}
              </Text>
            </View>
          )}
        </View>
        {!thumb && (
          <View className="items-center">
            <Icon name={style.icon} color="on-surface-variant" size={96} />
          </View>
        )}
        <View />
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
