// TextInput Component — matches SoulMate.dc.html's 2px-border / 14px-radius input style
import React, { useState } from 'react';
import { View, TextInput as RNTextInput, Text, StyleSheet, TextInputProps as RNTextInputProps } from 'react-native';
import { colors, spacing, typography, radius } from '@/theme';

interface TextInputProps extends RNTextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  multiline?: boolean;
}

export const TextInput: React.FC<TextInputProps> = ({
  label,
  error,
  helperText,
  icon,
  fullWidth = true,
  multiline = false,
  style,
  ...props
}) => {
  const [focused, setFocused] = useState(false);

  const borderColor = error ? colors.error : focused ? colors.green : colors.line;

  const styles = StyleSheet.create({
    container: {
      ...(fullWidth && { width: '100%' }),
    },
    label: {
      ...typography.sizes.label,
      marginBottom: 7,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: multiline ? 'flex-start' : 'center',
      borderWidth: 2,
      borderColor,
      borderRadius: multiline ? 16 : radius.input,
      paddingHorizontal: 15,
      paddingVertical: multiline ? 13 : 0,
      backgroundColor: colors.white,
      height: multiline ? undefined : 52,
    },
    input: {
      flex: 1,
      ...typography.sizes.body,
      height: multiline ? 90 : '100%',
      textAlignVertical: multiline ? 'top' : 'center',
      padding: 0,
      // Web-only: react-native-web renders this as a real <input>/<textarea>,
      // and browsers draw their own focus ring on top of our custom
      // border-color focus state (the double-box look). We already show
      // focus via borderColor above, so suppress the browser's own outline.
      // No effect on native iOS/Android, which don't have this at all.
      outlineStyle: 'none',
      outlineWidth: 0,
    } as any,
    error: {
      ...typography.sizes.small,
      color: colors.error,
      marginTop: 9,
    },
    helperText: {
      ...typography.sizes.small,
      marginTop: 9,
    },
    icon: {
      marginRight: spacing.sm,
    },
  });

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}

      <View style={styles.inputContainer}>
        {icon && <View style={styles.icon}>{icon}</View>}

        <RNTextInput
          style={[styles.input, style]}
          placeholderTextColor={colors.mutedLight}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          multiline={multiline}
          {...props}
        />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {helperText && !error ? <Text style={styles.helperText}>{helperText}</Text> : null}
    </View>
  );
};

export default TextInput;
