import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-context';

// ───────────────────────────── Ícones ─────────────────────────────
type FeatherName = ComponentProps<typeof Feather>['name'];
export type IconName = FeatherName | 'pill' | 'hospital';

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const { colors, scale } = useTheme();
  const tint = color ?? colors.ink;
  const px = Math.round(size * (scale > 1 ? 1.08 : 1));

  if (name === 'pill') return <MaterialCommunityIcons name="pill" size={px} color={tint} />;
  if (name === 'hospital') return <MaterialCommunityIcons name="hospital-building" size={px} color={tint} />;
  return <Feather name={name} size={px} color={tint} />;
}

// ───────────────────────────── Texto ─────────────────────────────
type Variant = 'title' | 'heading' | 'label' | 'body' | 'muted' | 'caption' | 'section';

const VARIANTS: Record<Variant, TextStyle> = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  label: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' },
  muted: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
  caption: { fontSize: 13.5, lineHeight: 18, fontWeight: '500' },
  section: { fontSize: 13, lineHeight: 18, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
};

export function AppText({
  variant = 'body',
  color,
  style,
  children,
  numberOfLines,
  align,
}: {
  variant?: Variant;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  align?: 'left' | 'center' | 'right';
}) {
  const { colors, scale } = useTheme();
  const base = VARIANTS[variant];
  const muted = variant === 'muted' || variant === 'section' || variant === 'caption';

  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        base,
        {
          fontSize: (base.fontSize ?? 16) * scale,
          lineHeight: (base.lineHeight ?? 22) * scale,
          color: color ?? (muted ? colors.mute : colors.ink),
          textAlign: align,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

// ───────────────────────────── Cartão e selo ─────────────────────────────
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderColor: colors.line,
          borderWidth: 1,
          borderRadius: 20,
          padding: 16,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export type Tone = 'teal' | 'amber' | 'blue' | 'rose';

export function toneColors(tone: Tone, colors: ReturnType<typeof useTheme>['colors']) {
  switch (tone) {
    case 'amber':
      return { fg: colors.amberInk, bg: colors.amberTint };
    case 'blue':
      return { fg: colors.blue, bg: colors.blueTint };
    case 'rose':
      return { fg: colors.rose, bg: colors.card };
    default:
      return { fg: colors.teal, bg: colors.tealTint };
  }
}

export function IconBox({ name, tone = 'teal' }: { name: IconName; tone?: Tone }) {
  const { colors } = useTheme();
  const { fg, bg } = toneColors(tone, colors);
  return (
    <View
      style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={name} color={fg} />
    </View>
  );
}

export function Badge({ label, tone = 'teal', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const { colors } = useTheme();
  const { fg, bg } = toneColors(tone, colors);
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: bg }}
    >
      {icon ? <Icon name={icon} size={14} color={fg} /> : null}
      <AppText variant="caption" color={fg} style={{ fontWeight: '700' }}>
        {label}
      </AppText>
    </View>
  );
}

// ───────────────────────────── Botão ─────────────────────────────
type ButtonVariant = 'primary' | 'secondary' | 'sos' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  accessibilityLabel,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const palette = {
    primary: { bg: colors.btn, fg: colors.onBtn, border: colors.btn },
    sos: { bg: colors.sos, fg: colors.onSos, border: colors.sos },
    secondary: { bg: 'transparent', fg: colors.ink, border: colors.line },
    danger: { bg: 'transparent', fg: colors.danger, border: colors.danger },
  }[variant];
  const blocked = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!blocked, busy: !!loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 52,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: palette.border,
          backgroundColor: palette.bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          paddingHorizontal: 16,
          paddingVertical: 12,
          opacity: blocked ? 0.6 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={palette.fg} /> : icon ? <Icon name={icon} size={20} color={palette.fg} /> : null}
      <AppText variant="label" color={palette.fg} style={{ flexShrink: 1 }} align="center">
        {label}
      </AppText>
    </Pressable>
  );
}

export function IconButton({
  name,
  label,
  onPress,
  color,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Icon name={name} color={color} />
    </Pressable>
  );
}

// ───────────────────────────── Campo de texto ─────────────────────────────
export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  secure,
  error,
  hint,
  keyboardType,
  autoCapitalize = 'none',
  maxLength,
  multiline,
  returnKeyType,
  onSubmitEditing,
  autoComplete,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  icon?: IconName;
  secure?: boolean;
  error?: string | null;
  hint?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maxLength?: number;
  multiline?: boolean;
  returnKeyType?: 'done' | 'next' | 'go';
  onSubmitEditing?: () => void;
  autoComplete?: ComponentProps<typeof TextInput>['autoComplete'];
}) {
  const { colors, scale } = useTheme();
  const [hidden, setHidden] = useState(!!secure);
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label" style={{ fontSize: 15 * scale }}>
        {label}
      </AppText>
      <View
        style={{
          minHeight: 54,
          borderRadius: 14,
          borderWidth: focused || error ? 2 : 1.5,
          borderColor: error ? colors.danger : focused ? colors.blue : colors.line,
          backgroundColor: colors.card,
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          paddingHorizontal: 14,
          gap: 10,
        }}
      >
        {icon ? <Icon name={icon} size={20} color={colors.mute} /> : null}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.mute}
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          autoComplete={autoComplete}
          maxLength={maxLength}
          multiline={multiline}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            { flex: 1, color: colors.ink, fontSize: 17 * scale, paddingVertical: multiline ? 14 : 12 },
            multiline ? { minHeight: 96, textAlignVertical: 'top' } : null,
            // remove o contorno padrão do navegador (o contorno é desenhado pelo contêiner)
            ({ outlineStyle: 'none' } as unknown as TextStyle),
          ]}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar senha' : 'Ocultar senha'}
            onPress={() => setHidden((v) => !v)}
            hitSlop={8}
          >
            <Icon name={hidden ? 'eye' : 'eye-off'} size={20} color={colors.mute} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="muted" color={colors.danger} style={{ fontWeight: '600' }}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption">{hint}</AppText>
      ) : null}
    </View>
  );
}

// ───────────────────────────── Controles ─────────────────────────────
export function Toggle({
  value,
  onValueChange,
  label,
  disabled,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: colors.line, true: colors.teal }}
      thumbColor={colors.card}
    />
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  wrap,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  wrap?: boolean; // true: quebra em duas colunas (útil com 4 ou mais opções)
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: wrap ? 'wrap' : 'nowrap', gap: 8 }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={{
              flex: wrap ? undefined : 1,
              flexGrow: 1,
              flexBasis: wrap ? '45%' : undefined,
              minHeight: 48,
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: selected ? colors.btn : colors.line,
              backgroundColor: selected ? colors.tealTint : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppText variant="label" color={selected ? colors.teal : colors.ink} style={{ fontSize: 15 }}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

// Opção grande de resposta (uma só escolha = "radio"; várias = "checkbox").
export function OptionButton({
  label,
  selected,
  onPress,
  multi,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  multi?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 64,
        borderRadius: 16,
        borderWidth: selected ? 2 : 1.5,
        borderColor: selected ? colors.teal : colors.line,
        backgroundColor: selected ? colors.tealTint : colors.card,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingHorizontal: 18,
        paddingVertical: 12,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: multi ? 8 : 13,
          borderWidth: 2,
          borderColor: selected ? colors.teal : colors.line,
          backgroundColor: selected ? colors.teal : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {selected ? <Icon name="check" size={16} color={colors.onBtn} /> : null}
      </View>
      <AppText variant="label" style={{ fontSize: 18, flex: 1 }}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  title: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 10 }}>
      <IconBox name={icon} tone="blue" />
      <AppText variant="heading" align="center">
        {title}
      </AppText>
      <AppText variant="muted" align="center">
        {text}
      </AppText>
      {actionLabel && onAction ? <Button label={actionLabel} icon="plus" onPress={onAction} style={{ alignSelf: 'stretch', marginTop: 6 }} /> : null}
    </Card>
  );
}

// ───────────────────────────── Estrutura de tela ─────────────────────────────
export function Screen({
  children,
  bottomInset,
  keyboard,
}: {
  children: ReactNode;
  bottomInset?: boolean;
  keyboard?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: (bottomInset ? insets.bottom : 0) + 28,
          paddingHorizontal: 20,
          gap: 14,
          width: '100%',
          maxWidth: 640,
          alignSelf: 'center',
        }}
        keyboardShouldPersistTaps={keyboard ? 'handled' : 'never'}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  back,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
}) {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={{ gap: 6 }}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' }}
        >
          <Icon name="chevron-left" size={24} color={colors.blue} />
          <AppText variant="label" color={colors.blue}>
            Voltar
          </AppText>
        </Pressable>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <AppText variant="title">{title}</AppText>
          {subtitle ? <AppText variant="muted">{subtitle}</AppText> : null}
        </View>
        {right}
      </View>
    </View>
  );
}
