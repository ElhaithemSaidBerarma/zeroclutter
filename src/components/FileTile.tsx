import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Image } from '@/components/Image';
import { Text } from '@/components/Text';
import { extOf, fileTypeOf } from '@/services/decks';
import { cachedPreview, loadPreview, type FilePreview } from '@/services/files';

/** File tile for the Bin and Kept grids (tasks 3.2, 4.8): PDF page or APK icon when there is a preview, else type icon; name below. */
export function FileTile({ path }: { path: string }) {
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
