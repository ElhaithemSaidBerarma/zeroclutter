import { useTranslation } from 'react-i18next';

import { ScreenPlaceholder } from '@/components/ScreenPlaceholder';

export default function PermissionScreen() {
  const { t } = useTranslation();
  return <ScreenPlaceholder title={t('screens.permission')} />;
}
