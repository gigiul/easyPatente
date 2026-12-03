import { ThemedText } from '@/components/ThemedText';
import { useThemeColor } from '@/hooks/useThemeColor';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

interface StudyFilterToggleProps {
  /** true = questions whose correct answer is "true", false = "false". */
  value: boolean;
  onChange: (value: boolean) => void;
  trueCount?: number;
  falseCount?: number;
}

export function StudyFilterToggle({
  value,
  onChange,
  trueCount,
  falseCount,
}: StudyFilterToggleProps) {
  const { t } = useTranslation();
  const background = useThemeColor({ light: '#F3F4F6', dark: '#1F2937' }, 'background');
  const activeBackground = useThemeColor({ light: '#FFFFFF', dark: '#374151' }, 'background');
  const inactiveText = useThemeColor({ light: '#6B7280', dark: '#9CA3AF' }, 'text');

  const label = (base: string, count?: number) =>
    typeof count === 'number' ? `${base} (${count})` : base;

  return (
    <View style={[styles.toggle, { backgroundColor: background }]}>
      <Pressable
        style={[
          styles.toggleButton,
          value && [styles.toggleButtonActive, { backgroundColor: activeBackground }],
        ]}
        onPress={() => onChange(true)}
        accessibilityRole="button"
      >
        <Ionicons
          name="checkmark-circle"
          size={16}
          color={value ? '#059669' : inactiveText}
        />
        <ThemedText
          style={[
            styles.toggleLabel,
            { color: value ? '#059669' : inactiveText },
            value && styles.toggleLabelActive,
          ]}
        >
          {label(t('study.trueShort'), trueCount)}
        </ThemedText>
      </Pressable>

      <Pressable
        style={[
          styles.toggleButton,
          !value && [styles.toggleButtonActive, { backgroundColor: activeBackground }],
        ]}
        onPress={() => onChange(false)}
        accessibilityRole="button"
      >
        <Ionicons
          name="close-circle"
          size={16}
          color={!value ? '#EF4444' : inactiveText}
        />
        <ThemedText
          style={[
            styles.toggleLabel,
            { color: !value ? '#EF4444' : inactiveText },
            !value && styles.toggleLabelActive,
          ]}
        >
          {label(t('study.falseShort'), falseCount)}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 4,
    borderRadius: 12,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  toggleButtonActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  toggleLabelActive: {
    fontWeight: '700',
  },
});
