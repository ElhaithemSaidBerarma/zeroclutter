import { useTranslation } from 'react-i18next';

import { ScreenPlaceholder } from '@/components/ScreenPlaceholder';

export default function DecksScreen() {
  const { t } = useTranslation();
  return <ScreenPlaceholder title={t('tabs.decks')} />;
}
