import dotenv from 'dotenv';
import { ConfigContext, ExpoConfig } from 'expo/config';

// Expo carica già EXPO_PUBLIC_* da .env, ma per --clear serve fallback
dotenv.config({ override: false });

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Quiz Patente 2026',
  slug: 'easyPatente',
  description: 'Quiz patente multilingua',
  version: '1.0.12',
  orientation: 'portrait',
  icon: './assets/images/IOSquizpatente.png',
  scheme: 'easypatente',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.gigiul.easyPatente',
  },
  android: {
    package: 'com.gigiul.easyPatente',
    adaptiveIcon: {
      foregroundImage: './assets/images/android-quizpatente.png',
      backgroundColor: '#f5a4cc',
    },
    permissions: ['RECORD_AUDIO'],
  },
  web: {
    bundler: 'metro',
    output: 'static',
    name: 'Quiz Patente 2026',
    shortName: 'QuizPatente',
    description: 'Quiz patente multilingua',
    favicon: './assets/images/IOSquizpatente.png',
    backgroundColor: '#f5a4cc',
    themeColor: '#2563EB',
    display: 'standalone',
    scope: '/',
    startUrl: '/',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#f5a4cc',
      },
    ],
    [
      '@edkimmel/expo-audio-stream',
      {
        microphonePermission:
          'Consenti a Quiz Patente 2026 di usare il microfono per la chat vocale con l’AI.',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    editorialApproved: process.env.SEO_EDITORIAL_APPROVED === "true",
    seoIndexable: process.env.VERCEL_ENV === "production",
    previewOrigin: process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : undefined,
    productAnalyticsEnabled: process.env.EXPO_PUBLIC_PRODUCT_ANALYTICS === 'true' || process.env.VERCEL_ENV === 'preview',
    router: {},
    eas: {
      projectId: 'f14f10d2-5092-4112-8da1-7fdbadd07ae4',
    },
    // Serve solo a rendere disponibili i valori in fase di build/config.
    // Il client Supabase vero e proprio legge da `lib/supabase.ts`.
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '',
    supabaseAnonKey:
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      process.env.SUPABASE_PUBLISHABLE_KEY ??
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
      process.env.SUPABASE_ANON_KEY ??
      '',
    supabaseStorageUrl:
      process.env.EXPO_PUBLIC_SUPABASE_STORAGE_URL ??
      process.env.SUPABASE_STORAGE_URL ??
      '',
  },
});
