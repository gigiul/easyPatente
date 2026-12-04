import { useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { chooseProduct, currentChoice, productAvailable, subscribeChoice } from '@/lib/productAnalytics';
import { ThemedText } from './ThemedText';
import { ThemedButton } from './ThemedButton';
import { useTranslation } from '@/hooks/useTranslation';
export function ProductConsent({ settings = false }: { settings?: boolean }) {
  const choice = useSyncExternalStore(subscribeChoice, currentChoice, () => null);
  const { t } = useTranslation();
  const [error, setError] = useState(false);
  if (!settings && (!productAvailable || choice)) return null;
  if (!productAvailable && !choice) return null;
  const choose = (yes: boolean) => {
    setError(false);
    chooseProduct(yes).catch(() => setError(true));
  };
  return (
    <View style={{ gap: 8, padding: 12 }}>
      <ThemedText>{t('tracking.notice')}</ThemedText>
      {choice && <ThemedText>{t('tracking.' + choice)}</ThemedText>}
      {productAvailable && <ThemedButton title={t('tracking.accept')} onPress={() => choose(true)} />}
      <ThemedButton title={t('tracking.refuse')} onPress={() => choose(false)} />
      {error && <ThemedText>{t('tracking.retry')}</ThemedText>}
    </View>
  );
}
