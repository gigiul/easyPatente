import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Dimensions, Platform, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { currentChoice, subscribeChoice, track } from '@/lib/productAnalytics';
import { supportedSale, type Origin } from '@/lib/premium';
import { useFeatureFlagsStore } from '@/store/featureFlags';

// A marker inside the CTA allows the same exposure rule on scrollable lists and tabs.
export function PremiumExposure({ origin }: { origin: Origin }) {
  const ref = useRef<View>(null),
    focused = useIsFocused(),
    sales = useFeatureFlagsStore((s) => s.flags.premium_checkout);
  const choice = useSyncExternalStore(subscribeChoice, currentChoice, () => null);
  useEffect(() => {
    if (!focused || !sales || !supportedSale || choice !== 'accepted') return;
    let seen = false,
      cancelled = false;
    const record = () => {
      if (!seen && !cancelled) {
        seen = true;
        track('premium_cta_viewed', { entry_point: origin });
      }
    };
    if (Platform.OS === 'web' && typeof IntersectionObserver !== 'undefined' && ref.current) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          record();
          observer.disconnect();
        }
      });
      observer.observe(ref.current as unknown as Element);
      return () => observer.disconnect();
    }
    const sample = () =>
      ref.current?.measureInWindow((x, y, w, h) => {
        const screen = Dimensions.get('window');
        if (w > 0 && h > 0 && x + w > 0 && x < screen.width && y + h > 0 && y < screen.height) {
          record();
          clearInterval(timer);
        }
      });
    const timer = setInterval(sample, 500);
    sample();
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [focused, sales, choice, origin]);
  return (
    <View
      ref={ref}
      pointerEvents="none"
      collapsable={false}
      style={{ position: 'absolute', height: 1, width: 1 }}
    />
  );
}
