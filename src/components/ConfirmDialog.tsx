import { Modal, Pressable, View } from 'react-native';

import { Text } from './Text';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Font for the dialog's text when it is in another language than the app (e.g. 'font-arabic'). */
  fontClass?: string;
};

/** Rounded, themed replacement for the system Alert. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  fontClass,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      <Pressable onPress={onCancel} className="flex-1 items-center justify-center bg-on-background/40 px-page-margin">
        {/* Inner Pressable stops taps on the card from closing it. */}
        <Pressable className="w-full max-w-md gap-gutter-lg rounded-xl bg-surface p-gutter-xl">
          <Text className={`text-headline-md text-on-surface ${fontClass ?? 'font-headline'}`}>{title}</Text>
          <Text className={`text-body-md text-on-surface-variant ${fontClass ?? 'font-body'}`}>{message}</Text>
          <View className="flex-row gap-gutter-sm pt-gutter-sm">
            <Pressable
              onPress={onCancel}
              className="min-h-[48px] flex-1 items-center justify-center rounded-full border border-outline-variant bg-surface">
              <Text className={`text-label-lg text-on-surface ${fontClass ?? 'font-label'}`}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              className="min-h-[48px] flex-1 items-center justify-center rounded-full bg-primary">
              <Text className={`text-label-lg text-on-primary ${fontClass ?? 'font-label'}`}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
