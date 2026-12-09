import { campaignAtEntry, syncProduct, track } from '@/lib/productAnalytics';
import { useAuth } from '@/hooks/useAuth';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useLanguage } from '@/hooks/useLanguage';
import i18n from '@/i18n';
import { clampSiteLanguages, DEFAULT_META, getSiteConfig, SITE_BASES } from '@/lib/siteConfig';
import { fetchLanguages } from '@/queries/languages';
import { fetchUserProfile } from '@/queries/user';
import { useFeatureFlagsStore } from '@/store/featureFlags';
import { useLanguagesStore } from '@/store/languages';
import { useUserProfileStore } from '@/store/user';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments, usePathname, useGlobalSearchParams, type Href } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';
import { ProductConsent } from '@/components/ProductConsent';
import { Walkthrough } from '@/components/Walkthrough';
import { useWalkthrough } from '@/store/walkthrough';
import { landingPaths } from '@/components/landing/copy';
import {nextTutorialStep} from '@/lib/onboarding';
import { useEffect, useRef } from 'react';
import 'react-native-reanimated';


// This is the main layout of the app
// It wraps your pages with the providers they need
export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const publicLanding = String(segments[0]) === '(public)';
  const userProfile = useUserProfileStore((state) => state.user);
  const pathname=usePathname(), params=useGlobalSearchParams();
  const dashboardPreview = publicLanding && pathname === "/dashboardPreview" && process.env.EXPO_PUBLIC_DASHBOARD_PREVIEW === "true";
  const destination=useRef<Href|null>(null);
  const flagsLoaded=useFeatureFlagsStore(s=>s.loaded);
  const onboarding=useFeatureFlagsStore(s=>s.flags.onboarding_v1);
  const guided = useWalkthrough(s => !!s.session);
  useEffect(() => {
    const tour = useWalkthrough.getState();
    if (!loading && tour.session && tour.session.account !== session?.user.id) tour.stop();
  }, [loading, session?.user.id]);
  useEffect(()=>{
    if(guided || loading || !session || userProfile?.id!==session.user.id || !flagsLoaded || !onboarding || pathname!=='/')return;
    let active=true;
    void nextTutorialStep(session.user.id).then(step=>{
      if(active && step)router.replace({pathname:'/onboarding' as any,params:{step:String(step)}});
    }).catch(()=>{});
    return ()=>{active=false;};
  },[loading,session?.user.id,userProfile?.id,flagsLoaded,onboarding,pathname,router,guided]);
  const languages = useLanguagesStore((state) => state.languages);
  const { setSecondaryLanguagePreference } = useLanguage();

  useEffect(() => {
    if (!loading && !dashboardPreview) void syncProduct(session?.user.id ?? null);
  }, [loading,session?.user.id,dashboardPreview]);
  const route=segments.join('/');
  useEffect(() => {
    const features = {study:'study',studyModule:'study',statistics:'statistics','(tabs)/chat':'chat'} as const;
    const feature=features[route as keyof typeof features];
    if(feature) track('feature_opened',{feature});
  }, [route]);

  // Per-subdomain meta (web); null → generic values (also during prerender)
  const site = getSiteConfig();
  const metaTitle = site?.meta.title ?? DEFAULT_META.title;
  const metaDescription = site?.meta.description ?? DEFAULT_META.description;

  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    // Initial fetch of languages - can be done without session now that RLS is open
    if (!publicLanding) fetchLanguages().catch(console.error);
  }, [publicLanding]);

  useEffect(() => {
    // Fetch profile and feature flags whenever session changes (after login)
    if (session?.user?.id && !dashboardPreview) {
      fetchUserProfile(session.user.id).catch(console.error);
      useFeatureFlagsStore.getState().fetchFlags();
    }
  }, [session,dashboardPreview]);

    useEffect(() => {
    // retrieve userProfile languages if set
    const { lang_primary, lang_secondary } = userProfile || {};
    const siteCfg = getSiteConfig();

    if (siteCfg) {
      // Dedicated site (e.g. bn.quizpatenteitaliana.it): primary kept within the
      // site pair (it by default, swappable), secondary optional (site language
      // only as out-of-site fallback). Client-side clamp only (no DB write).
      const { primary, secondary } = clampSiteLanguages(lang_primary, lang_secondary);
      if (primary) i18n.changeLanguage(primary);
      if (secondary) setSecondaryLanguagePreference(secondary);
      return;
    }

    if (lang_primary) {
      i18n.changeLanguage(lang_primary);
    }

    if (lang_secondary) {
      setSecondaryLanguagePreference(lang_secondary);
    }

    // Only set default language if profile is loaded AND has no lang_primary
    // This prevents Arabic from being set as default when languages load before profile
    if (userProfile && !lang_primary && languages.length > 0) {
      const setDefaultLanguage = async () => {
        const defaultLang = languages.find((l) => l.is_default) || languages[0];
        await i18n.changeLanguage(defaultLang.code);
      };
      setDefaultLanguage();
    }
  }, [languages, userProfile]);


  useEffect(() => {
    if (loading || publicLanding) {
      return;
    }

    const firstSegment = segments[0] as string;
    const inLoginScreen = firstSegment === 'login';
    const inSignupScreen = firstSegment === 'signup';
    const inTermsScreen = firstSegment === 'terms';
    const inPrivacyScreen = firstSegment === 'privacy';

    if (session) {
      if (inLoginScreen || inSignupScreen) {
        router.replace(destination.current??'/(tabs)');
        destination.current=null;
      }
    } else {
      if (!inLoginScreen && !inSignupScreen && !inTermsScreen && !inPrivacyScreen) {
        if(['/quiz','/examQuiz','/premiumReturn','/studyModule'].includes(pathname))
          destination.current={pathname,params} as Href;
        const campaign = campaignAtEntry();
        const browserEntry = pathname === '/' && Platform.OS === 'web' && !window.matchMedia('(display-mode: standalone)').matches;
        const origin = browserEntry ? window.location.origin : '';
        const entry = browserEntry ? landingPaths[origin === SITE_BASES.es ? 'es' : origin === SITE_BASES.bn ? 'bn' : 'it'] : '/login';
        router.replace((campaign ? { pathname: entry, params: { utm_source: campaign } } : entry) as Href);
      }
    }
  }, [session, loading, segments]);

  useEffect(() => {
    if (publicLanding || typeof document === 'undefined') return;

    document.title = metaTitle;

    const desc = document.head.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', metaDescription);

    // Self-referencing canonical + hreflang (same route on every subdomain)
    const ownedLinks: HTMLLinkElement[] = [];
    const upsertLink = (href: string, hreflang?: string) => {
      const sel = hreflang
        ? `link[rel="alternate"][hreflang="${hreflang}"]`
        : 'link[rel="canonical"]';
      let el = document.head.querySelector(sel) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', hreflang ? 'alternate' : 'canonical');
        if (hreflang) el.setAttribute('hreflang', hreflang);
        document.head.appendChild(el);
        ownedLinks.push(el);
      }
      el.setAttribute('href', href);
    };

    const path = window.location.pathname;
    upsertLink(window.location.origin + path);
    for (const [lang, base] of Object.entries(SITE_BASES)) {
      upsertLink(`${base}${path}`, lang);
    }
    upsertLink(`${SITE_BASES.it}${path}`, 'x-default');
    return () => { ownedLinks.forEach(link => link.remove()); };
  }, [metaTitle, metaDescription, publicLanding]);

  if (!publicLanding && (!loaded || loading)) {
    // Async font loading only occurs in development.
    // Wait for auth to finish loading to prevent unauthenticated API requests.
    return <Head><html lang="it" /><meta name="robots" content="noindex,follow" /></Head>;
  }

  return (
    <>
      {!publicLanding && <Head>
        <html lang="it" />
        <meta name="robots" content="noindex,follow" />
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
      </Head>}
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <View style={{ flex: 1 }}>
        <Stack>
        <Stack.Screen name="(public)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="signup" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="quiz" options={{ headerShown: false }} />
        <Stack.Screen name="quizBatch" options={{ headerShown: false }} />
        <Stack.Screen name="study" options={{ headerShown: false }} />
        <Stack.Screen name="studyModule" options={{ headerShown: false }} />
        <Stack.Screen name="statistics" options={{ headerShown: false }} />
        <Stack.Screen name="examQuiz" options={{ headerShown: false }} />
        <Stack.Screen name="terms" options={{ headerShown: false }} />
        <Stack.Screen name="privacy" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" />
      </Stack>
      <Walkthrough />
      {!dashboardPreview && pathname !== '/privacy' && <ProductConsent language={(pathname === '/empieza' || pathname.startsWith('/guias/')) ? 'es' : pathname === '/bn/start' ? 'bn' : undefined} />}
      </View>
      <StatusBar style="auto" />
    </ThemeProvider>
    </>
  );
}

export {ProductErrorBoundary as ErrorBoundary} from '@/components/ProductErrorBoundary';
