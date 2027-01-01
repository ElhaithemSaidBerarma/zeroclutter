// Setting rows shared by the first-setup onboarding page and Settings (task 3.5). Every change is saved
// and applied at once. The full Settings port (task 4.5) adds its other rows around these.
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Pressable, Switch, ToastAndroid, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Text } from '@/components/Text';
import { router, type Href } from 'expo-router';
import {
  getCardOrder,
  getSkippedFolders,
  isConfirmDelete,
  setConfirmDelete,
  setSkippedFolders,
  getKeepResurfaceMonths,
  isHapticsOn,
  KEEP_RESURFACE_OPTIONS,
  isLeftHanded,
  isSkipTrash,
  setCardOrder,
  setHapticsOn,
  setKeepResurfaceMonths,
  setLeftHanded,
  setSkipTrash,
} from '@/db/queries/settings';
import { GITHUB_URL, PRIVACY_URL } from '@/constants/links';
import { FOLDER_GROUPS } from '@/services/files';
import { useThemeStore } from '@/store/theme';
import {
  getNotifyTime,
  getTone,
  isNotifyOn,
  notificationsAvailable,
  setNotifyOn,
  setNotifyTime,
  setTone,
} from '@/services/notifications';
import { CARD_ORDERS } from '@/utils/cardOrder';
import { QUIET_END, QUIET_START, TIME_OPTIONS, TONES, type Tone } from '@/utils/notifyPlan';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColorMode, ThemeId } from '@/theme/tokens';

function Row({
  icon,
  title,
  subtitle,
  children,
  stacked,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  children: ReactNode;
  stacked?: boolean;
}) {
  return (
    <View className={`gap-3 px-4 py-3.5 ${stacked ? '' : 'flex-row items-center'}`}>
      {/* flex-1 only side by side: in a stacked row it let the title shrink to nothing (squished rows). */}
      <View className={`flex-row items-center gap-3 ${stacked ? '' : 'flex-1'}`}>
        <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-container">
          <Icon name={icon} color="on-primary-container" size={20} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-title text-title-md text-on-surface">{title}</Text>
          {!!subtitle && <Text className="font-body text-body-md text-on-surface-variant">{subtitle}</Text>}
        </View>
      </View>
      {children}
    </View>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row rounded-full border border-outline-variant bg-surface p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            className={`min-h-10 flex-1 items-center justify-center rounded-full px-3 ${active ? 'bg-keep' : ''}`}>
            <Text
              numberOfLines={1}
              className={`font-label text-label-lg ${active ? 'text-on-keep' : 'text-on-surface-variant'}`}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const { colors } = useTheme();
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={onChange}
      trackColor={{ true: colors.keep, false: colors['outline-variant'] }}
      thumbColor={colors.surface}
    />
  );
}

/** Saved-setting switch: reads once, writes on every change. */
function useSetting(read: () => boolean, write: (on: boolean) => void) {
  const [value, setValue] = useState(read);
  return [
    value,
    (on: boolean) => {
      write(on);
      setValue(on);
    },
  ] as const;
}

export function SettingsCard({ children }: { children: ReactNode }) {
  return (
    <View className="overflow-hidden rounded-xl border border-outline-variant/50 bg-surface shadow-sm">{children}</View>
  );
}

const Divider = () => <View className="mx-4 h-px bg-outline-variant/50" />;

/** Language, theme, light/dark. */
export function LookRows() {
  const { t } = useTranslation();
  const { themeId, colorMode, setTheme, setColorMode } = useThemeStore();
  return (
    <SettingsCard>
      <Row icon="translate" title={t('setup.language')} stacked>
        <LanguagePicker />
      </Row>
      <Divider />
      <Row icon="palette" title={t('setup.theme')} stacked>
        <Segmented<ThemeId>
          value={themeId}
          onChange={setTheme}
          options={[
            { value: 'original', label: t('setup.themeOriginal') },
            { value: 'electricMyth', label: t('setup.themeElectric') },
          ]}
        />
      </Row>
      <Divider />
      <Row icon="contrast" title={t('setup.appearance')} stacked>
        <Segmented<ColorMode>
          value={colorMode}
          onChange={setColorMode}
          options={[
            { value: 'system', label: t('setup.system') },
            { value: 'light', label: t('setup.light') },
            { value: 'dark', label: t('setup.dark') },
          ]}
        />
      </Row>
    </SettingsCard>
  );
}

/** Left-handed swipe, vibration, skip the trash. */
export function BehaviorRows() {
  const { t } = useTranslation();
  const [left, setLeft] = useSetting(isLeftHanded, setLeftHanded);
  const [haptics, setHaptics] = useSetting(isHapticsOn, setHapticsOn);
  const [skip, setSkip] = useSetting(isSkipTrash, setSkipTrash);
  const [confirm, setConfirm] = useSetting(isConfirmDelete, setConfirmDelete);
  return (
    <SettingsCard>
      <Row icon="pan_tool" title={t('setup.leftHanded')} subtitle={t('setup.leftHandedBody')}>
        <Toggle value={left} onChange={setLeft} label={t('setup.leftHanded')} />
      </Row>
      <Divider />
      <Row icon="vibration" title={t('setup.vibration')}>
        <Toggle value={haptics} onChange={setHaptics} label={t('setup.vibration')} />
      </Row>
      <Divider />
      <Row icon="delete_forever" title={t('setup.skipTrash')} subtitle={t('setup.skipTrashBody')}>
        <Toggle value={skip} onChange={setSkip} label={t('setup.skipTrash')} />
      </Row>
      <Divider />
      <Row icon="verified" title={t('settings.confirmDelete')} subtitle={t('settings.confirmDeleteBody')}>
        <Toggle value={confirm} onChange={setConfirm} label={t('settings.confirmDelete')} />
      </Row>
    </SettingsCard>
  );
}

/** Settings only (task 4.8): link to the Kept screen and the "show kept again" timer. */
export function KeptRows() {
  const { t } = useTranslation();
  const [months, setMonths] = useState(getKeepResurfaceMonths);
  const [order, setOrder] = useState(getCardOrder);
  return (
    <SettingsCard>
      {/* Task 4.9: wraps to two lines, five choices don't fit one segmented bar. */}
      <Row icon="shuffle" title={t('order.title')} subtitle={t('order.body')} stacked>
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
          {CARD_ORDERS.map((o) => {
            const active = o === order;
            return (
              <Pressable
                key={o}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setCardOrder(o);
                  setOrder(o);
                }}
                className={`min-h-10 justify-center rounded-full border px-4 ${
                  active ? 'border-keep bg-keep' : 'border-outline-variant bg-surface'
                }`}>
                <Text className={`font-label text-label-lg ${active ? 'text-on-keep' : 'text-on-surface-variant'}`}>
                  {t(`order.${o}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Row>
      <Divider />
      <Pressable accessibilityRole="button" onPress={() => router.push('/kept')} className="active:opacity-70">
        <Row icon="favorite" title={t('kept.title')} subtitle={t('kept.settingsBody')}>
          <Icon name="chevron_right" color="on-surface-variant" mirrorInRTL />
        </Row>
      </Pressable>
      <Divider />
      <Row icon="history" title={t('kept.resurface')} subtitle={t('kept.resurfaceBody')} stacked>
        <Segmented<string>
          value={String(months)}
          onChange={(v) => {
            setKeepResurfaceMonths(Number(v));
            setMonths(Number(v));
          }}
          options={KEEP_RESURFACE_OPTIONS.map((m) => ({ value: String(m), label: t(`kept.after.m${m}`) }))}
        />
      </Row>
    </SettingsCard>
  );
}

/** Task 4.4: Zitouna's reminders. Off until the user says yes (D11: opt-in). */
export function NotifyRows() {
  const { t } = useTranslation();
  const [on, setOn] = useState(isNotifyOn);
  const [time, setTime] = useState(getNotifyTime);
  const [tone, setToneState] = useState(getTone);
  const available = notificationsAvailable();
  return (
    <SettingsCard>
      <Row
        icon="notifications"
        title={t('notify.title')}
        subtitle={available ? t('notify.body') : t('notify.unavailable')}>
        <Toggle
          value={on}
          label={t('notify.title')}
          onChange={async (v) => {
            if (!available) return;
            const result = await setNotifyOn(v);
            setOn(result);
            if (v && !result) Alert.alert(t('notify.title'), t('notify.denied'));
          }}
        />
      </Row>
      {on && (
        <>
          <Divider />
          <Row icon="schedule" title={t('notify.time')} stacked>
            <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
              {TIME_OPTIONS.map((o) => {
                const active = o === time;
                return (
                  <Pressable
                    key={o}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setNotifyTime(o);
                      setTime(o);
                    }}
                    className={`min-h-10 justify-center rounded-full border px-4 ${
                      active ? 'border-keep bg-keep' : 'border-outline-variant bg-surface'
                    }`}>
                    <Text className={`font-label text-label-lg ${active ? 'text-on-keep' : 'text-on-surface-variant'}`}>
                      {o}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Row>
          <Divider />
          <Row icon="mood" title={t('notify.tone')} stacked>
            <Segmented<Tone>
              value={tone}
              onChange={(v) => {
                setTone(v);
                setToneState(v);
              }}
              options={TONES.map((v) => ({ value: v, label: t(`notify.${v}`) }))}
            />
          </Row>
          <Divider />
          {/* D11: fixed quiet hours, shown so the user knows. */}
          <Row icon="bedtime" title={t('settings.quietHours')} subtitle={t('settings.quietHoursBody')}>
            <Text className="font-body text-body-md text-on-surface-variant">
              {`${QUIET_START}:00 – ${String(QUIET_END).padStart(2, '0')}:00`}
            </Text>
          </Row>
        </>
      )}
    </SettingsCard>
  );
}

const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable
    accessibilityRole="checkbox"
    accessibilityState={{ checked: active }}
    onPress={onPress}
    className={`min-h-10 flex-row items-center gap-1.5 rounded-full border px-4 ${
      active ? 'border-keep bg-keep' : 'border-outline-variant bg-surface'
    }`}>
    {active && <Icon name="check" color="on-keep" size={16} />}
    <Text className={`font-label text-label-lg ${active ? 'text-on-keep' : 'text-on-surface-variant'}`}>{label}</Text>
  </Pressable>
);

/** Task 4.5: which folder groups the Files deck scans. At least one stays on. */
export function FolderRows() {
  const { t } = useTranslation();
  const [skipped, setSkipped] = useState(getSkippedFolders);
  const on = FOLDER_GROUPS.length - skipped.length;
  return (
    <SettingsCard>
      <Row
        icon="folder_open"
        title={t('settings.folders')}
        subtitle={t('settings.foldersSelected', { count: on, total: FOLDER_GROUPS.length })}
        stacked>
        <View className="flex-row flex-wrap gap-2">
          {FOLDER_GROUPS.map((g) => {
            const active = !skipped.includes(g.id);
            return (
              <Chip
                key={g.id}
                label={t(`settings.folder.${g.id}`)}
                active={active}
                onPress={() => {
                  if (active && on <= 1) return; // keep at least one folder
                  const next = active ? [...skipped, g.id] : skipped.filter((id) => id !== g.id);
                  setSkippedFolders(next);
                  setSkipped(next);
                }}
              />
            );
          })}
        </View>
      </Row>
    </SettingsCard>
  );
}

/** Kept while the app stays open: after a restart the developer tools are hidden again. */
let devToolsShown = false;
const DEV_TAPS = 5;

/** Task 4.5: privacy policy, project page, version. Five taps on the version show the developer tools. */
export function AboutRows() {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? '';
  const [taps, setTaps] = useState(0);
  const [devTools, setDevTools] = useState(devToolsShown);
  const tapVersion = () => {
    if (devTools) return;
    setTaps(taps + 1);
    if (taps + 1 < DEV_TAPS) return;
    devToolsShown = true;
    setDevTools(true);
  };
  return (
    <SettingsCard>
      <Pressable
        accessibilityRole="link"
        className="active:opacity-70"
        onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)}>
        <Row icon="shield" title={t('settings.privacy')} subtitle={t('settings.privacyBody')}>
          <Icon name="chevron_right" color="on-surface-variant" mirrorInRTL />
        </Row>
      </Pressable>
      <Divider />
      <Pressable
        accessibilityRole="link"
        className="active:opacity-70"
        onPress={() => void WebBrowser.openBrowserAsync(GITHUB_URL)}>
        <Row icon="star" title={t('settings.github')} subtitle={t('settings.githubBody')}>
          <Icon name="chevron_right" color="on-surface-variant" mirrorInRTL />
        </Row>
      </Pressable>
      <Divider />
      <Pressable onPress={tapVersion}>
        <Row icon="info" title={t('settings.version')}>
          <Text className="font-body text-body-md text-on-surface-variant">{version}</Text>
        </Row>
      </Pressable>
      {devTools && (
        <>
          <Divider />
          <Pressable
            accessibilityRole="button"
            className="active:opacity-70"
            onPress={() => router.push('/dev/tools' as Href)}>
            <Row icon="tune" title={t('settings.devTools')} subtitle={t('settings.devToolsBody')}>
              <Icon name="chevron_right" color="on-surface-variant" mirrorInRTL />
            </Row>
          </Pressable>
        </>
      )}
    </SettingsCard>
  );
}
