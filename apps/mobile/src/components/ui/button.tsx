import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text } from 'react-native';

import { theme } from '@/theme/tokens';

type Variant = 'primary' | 'secondary' | 'outline' | 'gold';
const look: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: theme.colors.primary, fg: theme.colors.onPrimary },
  gold: { bg: theme.colors.goldLight, fg: theme.colors.primaryDeep },
  secondary: { bg: theme.colors.accentSoft, fg: theme.colors.primary },
  outline: { bg: theme.colors.surface, fg: theme.colors.primary, border: theme.colors.border },
};

export function Button({ label, onPress, disabled = false, variant = 'primary', icon, compact = false }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: Variant;
  icon?: keyof typeof Ionicons.glyphMap;
  compact?: boolean;
}) {
  const { bg, fg, border } = look[variant];
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, compact && styles.compact, { backgroundColor: bg, borderColor: border ?? bg },
        (pressed || disabled) && styles.dimmed]}>
      {icon && <Ionicons name={icon} size={18} color={fg} />}
      <Text style={[styles.label, compact && { fontSize: 14 }, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 54, paddingHorizontal: 22, borderRadius: theme.radius.pill, borderWidth: 1,
    flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center' },
  compact: { minHeight: 40, paddingHorizontal: 16 },
  label: { fontSize: 16, fontFamily: theme.font.semibold, letterSpacing: 0.2 },
  dimmed: { opacity: 0.55 },
});
