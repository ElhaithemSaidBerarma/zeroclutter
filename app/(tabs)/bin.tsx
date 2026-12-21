import { useTranslation } from 'react-i18next';

import { ScreenPlaceholder } from '@/components/ScreenPlaceholder';

export default function BinScreen() {
  const { t } = useTranslation();
  return <ScreenPlaceholder title={t('tabs.bin')} />;
}
