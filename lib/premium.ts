import { Platform } from 'react-native';
import { useFeatureFlagsStore } from '@/store/featureFlags';
import { track } from './productAnalytics';
import { router } from 'expo-router';
export type Origin = 'profile' | 'chat' | 'home_category' | 'study_category';
export const supportedSale =
  Platform.OS === 'web' ||
  (Platform.OS === 'android' && process.env.EXPO_PUBLIC_DISTRIBUTION === 'direct_apk');
export function openPremium(origin: Origin) {
  if (!supportedSale || !useFeatureFlagsStore.getState().flags.premium_checkout) return;
  track('premium_cta_clicked', { entry_point: origin });
  router.push({ pathname: '/premium' as any, params: { origin } });
}
