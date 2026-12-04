import { useSubscription } from './useSubscription';
import { useUserProfileStore } from '@/store/user';
export function usePremiumStatus() {
  const { status, loading } = useSubscription();
  const profile = useUserProfileStore((s) => s.user);
  return { isPremium: status?.premium_active ?? profile?.is_premium ?? false, loading };
}
