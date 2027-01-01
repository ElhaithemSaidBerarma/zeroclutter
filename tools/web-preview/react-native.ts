// @ts-nocheck (react-native-web ships no types)
// The app code believes it runs on Android; libraries keep seeing the browser.
import * as RN from 'react-native-web';

export * from 'react-native-web';

export const Platform = {
  ...RN.Platform,
  OS: 'android',
  Version: 35,
  select: (spec: Record<string, unknown>) => spec.android ?? spec.native ?? spec.default,
};

export const ToastAndroid = {
  SHORT: 2000,
  LONG: 3500,
  show(message: string, ms: number) {
    const el = document.createElement('div');
    el.textContent = message;
    el.style.cssText =
      'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);max-width:80%;padding:12px 18px;border-radius:24px;background:#2b2e33;color:#fff;font:14px Inter_400Regular,system-ui;z-index:9999;text-align:center';
    document.body.append(el);
    setTimeout(() => el.remove(), ms);
  },
};

type Button = { text?: string; style?: string; onPress?: () => void };
/** Presses the main button, like a user who agrees. */
export const Alert = {
  alert: (_title: string, _body?: string, buttons: Button[] = []) =>
    void buttons
      .filter((b) => b.style !== 'cancel')
      .at(-1)
      ?.onPress?.(),
};

/** No native modules in a browser. */
export const TurboModuleRegistry = { get: () => null, getEnforcing: () => null };
export const NativeModules = {};
