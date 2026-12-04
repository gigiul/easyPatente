import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Platform, ScrollView } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { ThemedButton } from '@/components/ThemedButton';
import { supabase } from '@/lib/supabase';
import { supportedSale, type Origin } from '@/lib/premium';
import { track } from '@/lib/productAnalytics';
import { useTranslation } from '@/hooks/useTranslation';
import { useSubscription } from '@/hooks/useSubscription';
import { useFeatureFlagsStore } from '@/store/featureFlags';
export default function Premium() {
  const { t } = useTranslation(),
    router = useRouter(),
    { status } = useSubscription();
  const sales = useFeatureFlagsStore((s) => s.flags.premium_checkout);
  const params = useLocalSearchParams<{ origin: string }>();
  const origin: Origin = ['home_category', 'study_category', 'chat'].includes(params.origin)
    ? (params.origin as Origin)
    : 'profile';
  const busy = useRef(false),
    [error, setError] = useState(false),
    [pending, setPending] = useState(false);
  useEffect(() => {
    track('paywall_viewed', { entry_point: origin });
  }, [origin]);
  const checkout = async (plan: 'monthly' | 'six_month_pass' | 'portal') => {
    if (busy.current || !supportedSale) return;
    busy.current = true;
    setPending(true);
    setError(false);
    try {
      const { data, error } = await supabase.functions.invoke(
        plan === 'portal' ? 'create-portal-session' : 'create-checkout-session',
        { body: { plan, origin, native: Platform.OS === 'android' } },
      );
      if (error || !data?.url) throw Error('checkout');
      const u = new URL(data.url);
      if (u.protocol !== 'https:' || !['checkout.stripe.com', 'billing.stripe.com'].includes(u.hostname))
        throw Error('url');
      if (Platform.OS === 'web') window.location.assign(u.href);
      else await Linking.openURL(u.href);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setPending(false);
    }
  };
  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 60, gap: 16 }}>
        <ThemedText type="title">Premium</ThemedText>
        <ThemedText>{t('billing.benefits')}</ThemedText>
        {status?.valid_until && (
          <ThemedText>
            {t('billing.until')} {new Date(status.valid_until).toLocaleDateString()}
          </ThemedText>
        )}
        {status?.billing_state && (
          <ThemedText>
            {t('billing.status')} · {status.billing_state}
          </ThemedText>
        )}
        {status &&
          sales &&
          supportedSale &&
          status.source !== 'paid' &&
          !(status.premium_active && status.ai_allowed) &&
          !pending && (
            <>
              <ThemedButton title={t('billing.monthly')} onPress={() => void checkout('monthly')} />
              <ThemedButton title={t('billing.pass')} onPress={() => void checkout('six_month_pass')} />
            </>
          )}
        {status?.can_manage && supportedSale && (
          <ThemedButton title={t('billing.manage')} onPress={() => void checkout('portal')} />
        )}
        {pending && <ThemedText>{t('billing.wait')}</ThemedText>}
        {error && <ThemedText>{t('billing.error')}</ThemedText>}
        <ThemedButton
          title={t('billing.close')}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
        />
      </ScrollView>
    </ThemedView>
  );
}
