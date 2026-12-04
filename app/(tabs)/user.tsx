import {PremiumExposure} from '@/components/PremiumExposure';
import { LearningSummary } from '@/components/LearningSummary';
import { useFeatureFlagsStore } from '@/store/featureFlags';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import {useSubscription} from '@/hooks/useSubscription';
import {supportedSale,openPremium} from '@/lib/premium';
import {useFeatureFlagsStore as useBillingFlags} from '@/store/featureFlags';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppAlert as Alert } from '@/lib/alert';
import { clampSiteLanguages, getSiteConfig } from '@/lib/siteConfig';

import { LanguagePicker } from '@/components/LanguagePicker';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAuth } from '@/hooks/useAuth';
import { useThemeColor } from '@/hooks/useThemeColor';
import i18n from '@/i18n';
import { deleteUserAccount, updateUserLanguage, updateUserLanguages } from '@/queries/user';
import { useLanguagesStore } from '@/store/languages';
import { useUserProfileStore } from '@/store/user';

export default function UserScreen() {
  const { t } = useTranslation();
  const statisticsEnabled = useFeatureFlagsStore((state) => state.flags.learning_statistics);
  const router = useRouter();
  const {status:billing}=useSubscription();
  const sales=useBillingFlags(s=>s.flags.premium_checkout);

  const { signOut, session } = useAuth();
  const languages = useLanguagesStore((state) => state.languages);
  const userProfile = useUserProfileStore((state) => state.user);
  const [primaryLanguage, setPrimaryLanguage] = useState<string>('');
  const [secondaryLanguage, setSecondaryLanguage] = useState<string | null>('');
  const appVersion = Constants.expoConfig?.version || '1.0.0';

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardBackgroundColor = useThemeColor({ light: '#FFFFFF', dark: '#1F2937' }, 'background');
  const borderColor = useThemeColor({ light: '#E5E7EB', dark: '#374151' }, 'icon');
  const secondaryTextColor = useThemeColor({ light: '#6B7280', dark: '#9CA3AF' }, 'text');
  const accentColor = '#2563EB';
  const dangerColor = '#EF4444';

  useEffect(() => {
    const { lang_primary, lang_secondary } = userProfile || {};

    // Dedicated site (e.g. bn.quizpatenteitaliana.it): primary kept within the
    // site pair (it by default, swappable), secondary optional (site language
    // only as out-of-site fallback), client-side clamp only (no DB write).
    if (getSiteConfig()) {
      const { primary, secondary } = clampSiteLanguages(lang_primary, lang_secondary);
      if (primary) {
        setPrimaryLanguage(primary);
        i18n.changeLanguage(primary);
      }
      setSecondaryLanguage(secondary ?? '');
      return;
    }

    if (lang_primary) {
      setPrimaryLanguage(lang_primary);
      i18n.changeLanguage(lang_primary);
    }
    // Profile is the source of truth: sync even when secondary is null/cleared,
    // otherwise a transient effect run with the stale value sticks forever.
    if (userProfile) {
      setSecondaryLanguage(lang_secondary ?? '');
    }
    if (!lang_primary && languages.length > 0) {
      const setDefaultLanguage = async () => {
        const defaultLang = languages.find((l) => l.is_default) || languages[0];
        setPrimaryLanguage(defaultLang.code);
        await i18n.changeLanguage(defaultLang.code);
      };
      setDefaultLanguage();
    }
  }, [languages, userProfile]);

  const handlePrimaryLanguageChange = async (langCode: string) => {
    setPrimaryLanguage(langCode);
    await i18n.changeLanguage(langCode);
    await updateUserLanguage(langCode, 'primary');
  };

  const handleSecondaryLanguageChange = async (langCode: string) => {
    setSecondaryLanguage(langCode || null);
    await updateUserLanguage(langCode || null, 'secondary');
  };

  // Swap primary ↔ secondary (only when a secondary is set): lets the user use
  // their mother tongue as UI language even where the primary dropdown is locked
  // (dedicated site). Persists both languages in one DB update.
  const handleSwapLanguages = async () => {
    if (!primaryLanguage || !secondaryLanguage) return;
    const newPrimary = secondaryLanguage;
    const newSecondary = primaryLanguage;
    setPrimaryLanguage(newPrimary);
    setSecondaryLanguage(newSecondary);
    await i18n.changeLanguage(newPrimary);
    await updateUserLanguages(newPrimary, newSecondary);
  };

  // On a dedicated site the primary dropdown stays locked to the current value:
  // exclude the other member of the site pair when the secondary is empty.
  const site = getSiteConfig();
  const siteOtherLanguage =
    site && primaryLanguage ? site.languages.find((c) => c !== primaryLanguage) ?? null : null;

  const handleLogout = async () => {
    Alert.alert(
      t('user.logout'),
      t('auth.login.subtitle'), // Using a close enough key if logout confirm is missing
      [
        { text: t('user.cancel'), style: 'cancel' },
        {
          text: t('user.logout'),
          style: 'destructive',
          onPress: async () => {
            const { error } = await signOut();
            if (error) {
              Alert.alert('Error', error.message);
              return;
            }
            router.replace('/login');
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      t('user.deleteAccount'),
      t('user.deleteAccountConfirm'),
      [
        { text: t('user.cancel'), style: 'cancel' },
        {
          text: t('user.deleteAccount'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteUserAccount();
              await signOut();
              router.replace('/login');
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };



  const renderSettingRow = (icon: any, label: string, value?: string, onPress?: () => void) => (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: borderColor },
        pressed && onPress && styles.rowPressed,
      ]}
      onPress={onPress}
    >
      <View style={styles.rowLeft}>
        <View style={[styles.iconContainer, { backgroundColor: borderColor }]}>
          <Ionicons name={icon} size={20} color={accentColor} />
        </View>
        <ThemedText style={styles.rowLabel}>{label}</ThemedText>
      </View>
      <View style={styles.rowRight}>
        {value && <ThemedText style={[styles.rowValue, { color: secondaryTextColor }]}>{value}</ThemedText>}
        {onPress && <Ionicons name="chevron-forward" size={18} color={secondaryTextColor} />}
      </View>
    </Pressable>
  );

  return (
    <ThemedView style={[styles.container, { backgroundColor }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header Section */}
        <View style={styles.header}>
          <View style={[styles.avatarPlaceholder, { backgroundColor: accentColor }]}>
            <ThemedText style={styles.avatarText}>
              {session?.user?.email?.charAt(0).toUpperCase() || 'U'}
            </ThemedText>
          </View>
          <ThemedText type="title" style={styles.userName}>
            {session?.user?.email?.split('@')[0] || 'User'}
          </ThemedText>
          <ThemedText style={[styles.userEmail, { color: secondaryTextColor }]}>
            {session?.user?.email}
          </ThemedText>

          <View style={[styles.badge, { backgroundColor: (billing?.premium_active??userProfile?.is_premium) ? '#F59E0B' : borderColor }]}>
            <Ionicons name={(billing?.premium_active??userProfile?.is_premium) ? "star" : "person"} size={12} color={(billing?.premium_active??userProfile?.is_premium) ? "#FFF" : accentColor} />
            <ThemedText style={[styles.badgeText, { color: (billing?.premium_active??userProfile?.is_premium) ? "#FFF" : accentColor }]}>
              {(billing?.premium_active??userProfile?.is_premium) ? t('user.account.premium') : t('user.account.free')}
            </ThemedText>
          </View>
        </View>

        {/* DEV environment banner */}
        {process.env.EXPO_PUBLIC_ENV === 'development' && (
          <View style={styles.devBanner}>
            <Ionicons name="construct-outline" size={14} color="#7C3AED" />
            <ThemedText style={styles.devBannerText}>DEV</ThemedText>
          </View>
        )}

        {statisticsEnabled && <LearningSummary />}

        <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>
          {t('user.sections.study')}
        </ThemedText>
        <View style={[styles.card, { backgroundColor: cardBackgroundColor, borderColor }]}>
          {renderSettingRow(
            'checkmark-circle-outline',
            t('study.true'),
            undefined,
            () => router.push({ pathname: '/study' as any, params: { answerFilter: 'true' } })
          )}
          {renderSettingRow(
            'close-circle-outline',
            t('study.false'),
            undefined,
            () => router.push({ pathname: '/study' as any, params: { answerFilter: 'false' } })
          )}
        </View>

        {/* LINGUA - CORE FEATURE */}
        <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>
          {t('user.sections.language')}
        </ThemedText>
        <View style={[styles.card, { backgroundColor: cardBackgroundColor, borderColor }]}>
          <View style={styles.pickerContainer}>
            <LanguagePicker
              value={primaryLanguage}
              onChange={handlePrimaryLanguageChange}
              title={t('user.language.title')}
              excludeLanguage={secondaryLanguage || siteOtherLanguage}
              languages={languages}
            />
          </View>
          {primaryLanguage && secondaryLanguage ? (
            <>
              <View style={[styles.separator, { backgroundColor: borderColor }]} />
              <Pressable
                style={({ pressed }) => [styles.swapRow, pressed && styles.rowPressed]}
                onPress={handleSwapLanguages}
                accessibilityRole="button"
                accessibilityLabel={t('user.language.swap')}
              >
                <Ionicons name="swap-horizontal" size={18} color={accentColor} />
                <ThemedText style={[styles.swapText, { color: accentColor }]}>
                  {t('user.language.swap')}
                </ThemedText>
              </Pressable>
              <View style={[styles.separator, { backgroundColor: borderColor }]} />
            </>
          ) : (
            <View style={[styles.separator, { backgroundColor: borderColor }]} />
          )}
          <View style={styles.pickerContainer}>
            <LanguagePicker
              value={secondaryLanguage}
              onChange={handleSecondaryLanguageChange}
              title={t('user.secondaryLanguage.title')}
              excludeLanguage={primaryLanguage}
              allowNone
              languages={languages}
            />
          </View>
        </View>

        <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>
          {t('user.sections.legal')}
        </ThemedText>
        <View style={[styles.card, { backgroundColor: cardBackgroundColor, borderColor }]}>
          {renderSettingRow('school-outline', t('tutorial.replay'), undefined, ()=>router.push({pathname:'/onboarding' as any,params:{replay:'1'}}))}
          {supportedSale && sales && billing && !billing.can_manage && !(billing.premium_active && billing.ai_allowed) && <PremiumExposure origin="profile"/>}
          {supportedSale && billing && (billing.can_manage || sales && !(billing.premium_active && billing.ai_allowed)) && renderSettingRow('star-outline',t(billing.can_manage?'billing.manage':'billing.upgrade'),undefined,()=>billing.can_manage?router.push('/premium' as any):openPremium('profile'))}
          {renderSettingRow('document-text-outline', t('user.legal.terms'), undefined, () => router.push('/terms' as any))}
          {renderSettingRow('shield-checkmark-outline', t('user.legal.privacy'), undefined, () => router.push('/privacy' as any))}
          {renderSettingRow('information-circle-outline', t('user.legal.version'), appVersion)}
        </View>

        {/* Danger Zone */}
        <View style={styles.actionContainer}>
          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              { backgroundColor: cardBackgroundColor, borderColor: borderColor },
              pressed && styles.rowPressed,
            ]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={20} color={dangerColor} />
            <ThemedText style={[styles.actionButtonText, { color: dangerColor }]}>
              {t('user.logout')}
            </ThemedText>
          </Pressable>

          <Pressable onPress={handleDeleteAccount} style={styles.deleteLink}>
            <ThemedText style={[styles.deleteText, { color: secondaryTextColor }]}>
              {t('user.deleteAccount')}
            </ThemedText>
          </Pressable>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  devBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#EDE9FE',
    borderWidth: 1,
    borderColor: '#7C3AED',
    marginBottom: 8,
  },
  devBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
    letterSpacing: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarText: {
    color: '#FFF',
    fontSize: 32,
    fontWeight: '700',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  sectionTitle: {
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginLeft: 4,
    marginTop: 24,
    opacity: 0.6,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pickerContainer: {
    padding: 8,
  },
  separator: {
    height: 1,
    width: '100%',
  },
  swapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  swapText: {
    fontSize: 14,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  rowPressed: {
    opacity: 0.7,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 14,
  },
  actionContainer: {
    marginTop: 40,
    gap: 16,
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  deleteLink: {
    padding: 8,
  },
  deleteText: {
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});