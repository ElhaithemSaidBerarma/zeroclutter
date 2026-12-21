import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ScreenPlaceholder } from '@/components/ScreenPlaceholder';
import { Text } from '@/components/Text';

export default function SwipeScreen() {
  const { t } = useTranslation();
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  return (
    <ScreenPlaceholder title={t('screens.swipe')}>
      <Text className="font-mono text-label-lg text-on-surface-variant">deckId = {deckId}</Text>
    </ScreenPlaceholder>
  );
}
