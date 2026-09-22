// Button Component — matches SoulMate.dc.html's pill CTA / outline-back / ghost-skip patterns
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, typography } from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const HEIGHTS: Record<ButtonSize, number> = { sm: 40, md: 46, lg: 52 };

const getStyle = (variant: ButtonVariant, disabled: boolean) => {
  if (disabled) {
    return { background: colors.line, textColor: colors.mutedLight, border: colors.line };
  }
  switch (variant) {
    case 'primary':
      return { background: colors.yellow, textColor: colors.ink, border: colors.ink };
    case 'secondary':
      return { background: colors.green, textColor: colors.paper, border: colors.ink };
    case 'outline':
      return { background: 'transparent', textColor: colors.ink, border: colors.ink };
    case 'ghost':
    default:
      return { background: 'transparent', textColor: colors.muted, border: 'transparent' };
  }
};

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  textStyle,
}) => {
  const { background, textColor, border } = getStyle(variant, disabled);
  const height = HEIGHTS[size];

  const styles = StyleSheet.create({
    container: {
      height,
      backgroundColor: background,
      borderRadius: height / 2,
      borderWidth: variant === 'ghost' ? 0 : 2,
      borderColor: border,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      paddingHorizontal: spacing.lg,
      ...(fullWidth && { width: '100%' }),
      ...style,
    },
    text: {
      ...typography.sizes.button,
      color: textColor,
      marginRight: loading ? spacing.sm : 0,
      ...textStyle,
    },
  });

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
    >
      {loading && <ActivityIndicator size="small" color={textColor} style={{ marginRight: spacing.sm }} />}
      <Text style={styles.text}>{label}</Text>
    </TouchableOpacity>
  );
};

export default Button;
