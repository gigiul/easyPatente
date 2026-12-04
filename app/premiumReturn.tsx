import { Linking, Platform } from 'react-native';
import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ThemedButton } from '@/components/ThemedButton';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useSubscription } from '@/hooks/useSubscription';
import { useTranslation } from '@/hooks/useTranslation';
export default function PremiumReturn() {
  const { cancel, native } = useLocalSearchParams<{ cancel?: string; native?: string }>(),
    { status, refresh } = useSubscription(),
    { t } = useTranslation(),
    router = useRouter();
  useEffect(() => {
    if (cancel || status?.source === 'paid') return;
    let tries = 0;
    const timer = setInterval(() => {
      void refresh();
      if (++tries >= 6) clearInterval(timer);
    }, 2000);
    return () => clearInterval(timer);
  }, [cancel, status?.source, refresh]);
  return (
    <ThemedView style={{ flex: 1, padding: 24, paddingTop: 60, gap: 16 }}>
      <ThemedText type="title">Premium</ThemedText>
      <ThemedText>
        {t(cancel ? 'billing.cancelled' : status?.source === 'paid' ? 'billing.active' : 'billing.wait')}
      </ThemedText>
      {Platform.OS === 'web' && native === '1' && (
        <ThemedButton
          title={t('billing.openApp')}
          onPress={() => void Linking.openURL('easypatente://premiumReturn' + (cancel ? '?cancel=1' : ''))}
        />
      )}
      <ThemedButton title={t('billing.refresh')} onPress={() => void refresh()} />
      <ThemedButton title={t('billing.close')} onPress={() => router.replace('/(tabs)')} />
    </ThemedView>
  );
}
