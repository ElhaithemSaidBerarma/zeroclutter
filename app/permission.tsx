// Ported from design/theme-1-original/.../permission/code.html.
// The "denied" state is not in Stitch: same layout, our own text (task 1.1).
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Image } from '@/components/Image';
import { Text } from '@/components/Text';
import { HOME_ROUTE } from '@/constants/routes';
import { setOnboardingDone } from '@/db/queries/settings';
import { getMediaAccess, openAppSettings, requestMediaAccess } from '@/services/media';
import { useTheme } from '@/theme/ThemeProvider';

const REASONS: { icon: IconName; key: 'reasonBigFiles' | 'reasonPrivate' | 'reasonConfirm' }[] = [
  { icon: 'folder_zip', key: 'reasonBigFiles' },
  { icon: 'verified_user', key: 'reasonPrivate' },
  { icon: 'check_circle', key: 'reasonConfirm' },
];

function finish() {
  setOnboardingDone(true);
  router.replace(HOME_ROUTE);
}

export default function PermissionScreen() {
  const { t } = useTranslation();
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const { definition } = useTheme();

  // Coming back from the phone's Settings: continue if access was turned on there.
  useEffect(() => {
    if (!denied) return;
    const sub = AppState.addEventListener('change', async (state) => {
      if (state !== 'active') return;
      const access = await getMediaAccess();
      if (access === 'all' || access === 'limited') finish();
    });
    return () => sub.remove();
  }, [denied]);

  const ask = async (photosOnly: boolean) => {
    setBusy(true);
    try {
      const access = await requestMediaAccess(photosOnly);
      // 'limited' (user picked some photos) is fine: we work with what we can see.
      if (access === 'all' || access === 'limited') finish();
      else setDenied(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 justify-between gap-6 px-page-margin py-6">
        <View className="flex-1 justify-center gap-6">
          {denied ? (
            <View className="w-full items-center rounded-xl border border-outline-variant/50 bg-surface p-6 shadow-md">
              <View className="h-24 w-24 items-center justify-center rounded-full bg-delete-container">
                <Icon name="no_photography" color="on-delete-container" size={40} />
              </View>
            </View>
          ) : (
            // Design: image h-56 (224px) + p-4. The card takes the space left on screen, up to that
            // size, so both buttons stay visible on shorter phones (no scrolling).
            <View className="max-h-[256px] min-h-[120px] w-full flex-1 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface p-4 shadow-md">
              <Image
                source={require('../assets/images/permission.webp')}
                contentFit="cover"
                accessibilityLabel={t('permission.imageAlt')}
                style={{ width: '100%', height: '100%', borderRadius: definition.radii.lg }}
              />
            </View>
          )}

          <View className="gap-2">
            <Text className="text-center font-display text-display-lg-mobile text-on-background">
              {t(denied ? 'permission.deniedTitle' : 'permission.title')}
            </Text>
            <Text className="text-center font-body text-body-md text-on-surface-variant">
              {t(denied ? 'permission.deniedBody' : 'permission.body')}
            </Text>
          </View>

          <View className="gap-4 rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-sm">
            {REASONS.map((reason) => (
              <View key={reason.key} className="flex-row items-center gap-3.5">
                <View className="h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-container">
                  <Icon name={reason.icon} color="on-primary-container" />
                </View>
                <Text className="flex-1 text-left font-title text-title-md text-on-surface">
                  {t(`permission.${reason.key}`)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View className="gap-3 pb-2">
          {denied ? (
            <>
              <Button label={t('permission.openSettings')} onPress={() => void openAppSettings()} />
              <Button label={t('permission.notNow')} variant="secondary" onPress={finish} />
            </>
          ) : (
            <>
              <Button label={t('permission.allow')} onPress={() => void ask(false)} disabled={busy} />
              <Button
                label={t('permission.photosOnly')}
                variant="secondary"
                onPress={() => void ask(true)}
                disabled={busy}
              />
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
