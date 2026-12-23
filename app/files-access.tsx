// Explanation before asking for All files access (task 3.1; Google reviews this permission).
// Not in Stitch: same layout as the photo permission screen.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { filesSupported, hasAllFilesAccess, requestAllFilesAccess } from '@/services/files';

const REASONS: { icon: IconName; key: 'reasonFind' | 'reasonLocal' | 'reasonConfirm' }[] = [
  { icon: 'folder_zip', key: 'reasonFind' },
  { icon: 'verified_user', key: 'reasonLocal' },
  { icon: 'check_circle', key: 'reasonConfirm' },
];

/** Back where we came from; with ?next=<deckId> (Files deck) straight into that deck once allowed. */
function leave(next: string | undefined, allowed: boolean) {
  if (next && allowed) router.replace({ pathname: '/swipe/[deckId]', params: { deckId: next } });
  else if (router.canGoBack()) router.back();
}

export default function FilesAccessScreen() {
  const { t } = useTranslation();
  const [asked, setAsked] = useState(false);
  const { next } = useLocalSearchParams<{ next?: string }>();

  // Coming back from Settings: continue if access was turned on there.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && hasAllFilesAccess()) leave(next, true);
    });
    return () => sub.remove();
  }, [next]);

  const supported = filesSupported();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 justify-between gap-6 px-page-margin py-6">
        <View className="flex-1 justify-center gap-6">
          <View className="items-center">
            <View className="h-24 w-24 items-center justify-center rounded-full bg-unsure-container">
              <Icon name="folder" color="on-unsure-container" size={44} />
            </View>
          </View>
          <View className="gap-2">
            <Text className="text-center font-display text-display-lg-mobile text-on-background">
              {t(supported ? 'filesAccess.title' : 'filesAccess.needsUpdateTitle')}
            </Text>
            <Text className="text-center font-body text-body-md text-on-surface-variant">
              {t(supported ? (asked ? 'filesAccess.askedBody' : 'filesAccess.body') : 'filesAccess.needsUpdateBody')}
            </Text>
          </View>
          {supported && (
            <View className="gap-4 rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-sm">
              {REASONS.map((reason) => (
                <View key={reason.key} className="flex-row items-center gap-3.5">
                  <View className="h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-container">
                    <Icon name={reason.icon} color="on-primary-container" />
                  </View>
                  <Text className="flex-1 text-left font-title text-title-md text-on-surface">
                    {t(`filesAccess.${reason.key}`)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View className="gap-3 pb-2">
          {supported && (
            <Button
              label={t('filesAccess.allow')}
              onPress={() => {
                setAsked(true);
                requestAllFilesAccess();
              }}
            />
          )}
          <Button label={t('filesAccess.notNow')} variant="secondary" onPress={() => leave(next, false)} />
        </View>
      </View>
    </SafeAreaView>
  );
}
