import type { ComponentType, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, inputHeight, radius, shadowCard, space, touchTarget, type } from '@/theme';

type IconType = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

// ---------- Button ----------

type Variant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon: Icon,
  disabled,
  loading,
  block,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconType;
  disabled?: boolean;
  loading?: boolean;
  block?: boolean;
  accessibilityLabel?: string;
}) {
  const fg = variant === 'destructive' ? colors.white : colors.charcoal900;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && { backgroundColor: pressed ? colors.yellow600 : colors.yellow500 },
        variant === 'secondary' && {
          backgroundColor: pressed ? colors.canvas : colors.white,
          borderWidth: 1,
          borderColor: colors.charcoal900,
        },
        variant === 'tertiary' && { backgroundColor: pressed ? colors.canvas : 'transparent' },
        variant === 'destructive' && { backgroundColor: colors.error, opacity: pressed ? 0.85 : 1 },
        block && { alignSelf: 'stretch' },
        (disabled || loading) && { opacity: 0.45 },
        pressed && { transform: [{ translateY: 1 }] },
      ]}
    >
      {loading ? <ActivityIndicator color={fg} size="small" /> : Icon ? <Icon size={20} color={fg} strokeWidth={2} /> : null}
      <Text style={[type.label, { color: fg, fontFamily: variant === 'destructive' ? fonts.bodyBold : fonts.label }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({
  icon: Icon,
  label,
  onPress,
  color = colors.charcoal900,
}: {
  icon: IconType;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: 'rgba(37,42,45,0.08)' }]}
    >
      <Icon size={22} color={color} strokeWidth={2} />
    </Pressable>
  );
}

// ---------- TextField ----------

export function TextField({
  label,
  error,
  hint,
  ...input
}: TextInputProps & { label: string; error?: string | null; hint?: string }) {
  return (
    <View style={{ gap: space[2] }}>
      <Text style={type.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textSubtle}
        {...input}
        style={[styles.input, error ? { borderColor: colors.error } : null, input.multiline && { minHeight: 88, paddingTop: 12, textAlignVertical: 'top' }]}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[type.small, { color: colors.error }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={type.small}>{hint}</Text>
      ) : null}
    </View>
  );
}

// ---------- Layout bits ----------

export function Card({ children, style, onPress, accessibilityLabel }: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.canvas }, style]}
    >
      {children}
    </Pressable>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text style={[type.title, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[type.small, { textAlign: 'center' }]}>{body}</Text>
      {action ? <View style={{ marginTop: space[2] }}>{action}</View> : null}
    </View>
  );
}

export function Banner({ text, tone = 'error', onClose }: { text: string; tone?: 'error' | 'info' | 'success'; onClose?: () => void }) {
  const bg = tone === 'error' ? colors.errorBg : tone === 'success' ? colors.successBg : colors.infoBg;
  const dot = tone === 'error' ? colors.error : tone === 'success' ? colors.success : colors.info;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <Text style={[type.small, { color: colors.text, flex: 1 }]}>{text}</Text>
      {onClose ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={onClose} hitSlop={10}>
          <Text style={[type.label]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget,
    paddingHorizontal: space[5],
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
  },
  iconButton: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: inputHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: space[4],
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space[4],
  },
  empty: {
    alignItems: 'center',
    gap: space[2],
    paddingVertical: space[10],
    paddingHorizontal: space[6],
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[3],
    borderRadius: radius.md,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
});

export { shadowCard };
