import { useCallback, useState, useEffect } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState, Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useUserProfileStore } from '@/store/user';
export interface PremiumStatus {
  premium_active: boolean;
  ai_allowed: boolean;
  source: 'free' | 'manual' | 'paid';
  valid_until: string | null;
  billing_state: string | null;
  can_manage: boolean;
}
export function useSubscription() {
  const uid = useUserProfileStore((s) => s.user?.id);
  const [data, setData] = useState<{ uid: string; value: PremiumStatus } | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    const { data, error } = await supabase.rpc('my_premium_status');
    setData(error || !data ? null : { uid, value: data });
    setLoading(false);
  }, [uid]);
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refresh();
    });
    const visible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    if (Platform.OS === 'web' && typeof document !== 'undefined')
      document.addEventListener('visibilitychange', visible);
    return () => {
      sub.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined')
        document.removeEventListener('visibilitychange', visible);
    };
  }, [refresh]);
  return { status: data?.uid === uid ? data?.value : null, loading, refresh };
}
