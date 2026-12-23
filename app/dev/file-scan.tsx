// Dev check for task 3.1: times listing the usual clutter folders (goal: 5,000 files under 5 s).
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { defaultFileDirs, filesSupported, hasAllFilesAccess, listFiles, pickFolderFiles } from '@/services/files';
import { formatBytes } from '@/utils/format';

import type { ScannedFile } from '../../modules/file-scanner';

export default function FileScanTest() {
  const { t } = useTranslation();
  const [result, setResult] = useState<{ ms: number; total: number; files: ScannedFile[] } | null>(null);
  const [busy, setBusy] = useState(false);

  const scan = async () => {
    setBusy(true);
    const start = Date.now();
    try {
      const { files, total } = await listFiles(defaultFileDirs(), { limit: 20 });
      setResult({ ms: Date.now() - start, total, files });
    } finally {
      setBusy(false);
    }
  };

  const pick = async () => {
    const start = Date.now();
    const files = await pickFolderFiles();
    if (files) setResult({ ms: Date.now() - start, total: files.length, files: files.slice(0, 20) });
  };

  const access = filesSupported() ? (hasAllFilesAccess() ? 'yes' : 'no') : 'needs new build';
  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-4 p-page-margin">
        <Text className="font-headline text-headline-md text-on-background">{t('dev.fileScan')}</Text>
        <Text className="font-body text-body-md text-on-surface-variant">All files access: {access}</Text>
        <Button label={t('dev.grantFiles')} variant="secondary" onPress={() => router.push('/files-access')} />
        <Button label={t('dev.scanFiles')} onPress={() => void scan()} disabled={busy || !filesSupported()} />
        <Button label={t('dev.pickFolder')} variant="secondary" onPress={() => void pick()} />
        {result && (
          <View className="gap-2">
            <Text className="font-title text-title-md text-on-surface">
              {result.total} files · {result.ms} ms
            </Text>
            {result.files.map((f) => (
              <Text key={f.path} numberOfLines={1} className="font-body text-body-md text-on-surface-variant">
                {formatBytes(f.size)} · {f.sourceApp} · {f.name}
              </Text>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
