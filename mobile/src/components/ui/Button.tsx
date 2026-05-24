import React from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import { Text } from 'react-native-paper';

type ButtonSize = 'small' | 'medium' | 'large';
type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';

interface ButtonProps {
  children: React.ReactNode;
  onPress: () => void;
  size?: ButtonSize;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  fullWidth?: boolean;
}

const VARIANT_STYLES: Record<ButtonVariant, { bg: string; text: string; border?: string }> = {
  primary: { bg: '#4A90D9', text: '#FFFFFF' },
  secondary: { bg: '#ECF0F1', text: '#1A1A2E' },
  danger: { bg: '#E74C3C', text: '#FFFFFF' },
  success: { bg: '#27AE60', text: '#FFFFFF' },
  ghost: { bg: 'transparent', text: '#4A90D9', border: '#4A90D9' },
};

const SIZE_STYLES: Record<ButtonSize, { padding: number; fontSize: number; minHeight: number }> = {
  small: { padding: 10, fontSize: 14, minHeight: 44 },
  medium: { padding: 14, fontSize: 17, minHeight: 52 },
  large: { padding: 18, fontSize: 20, minHeight: 60 },
};

export function Button({
  children,
  onPress,
  size = 'large',
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
  labelStyle,
  fullWidth = true,
}: ButtonProps) {
  const variantStyle = VARIANT_STYLES[variant];
  const sizeStyle = SIZE_STYLES[size];
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      style={[
        styles.button,
        {
          backgroundColor: variantStyle.bg,
          paddingVertical: sizeStyle.padding,
          paddingHorizontal: sizeStyle.padding * 1.6,
          minHeight: sizeStyle.minHeight,
          borderWidth: variantStyle.border ? 2 : 0,
          borderColor: variantStyle.border || 'transparent',
          opacity: isDisabled ? 0.55 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variantStyle.text}
          size={size === 'small' ? 'small' : 'small'}
        />
      ) : (
        <Text
          style={[
            styles.label,
            {
              fontSize: sizeStyle.fontSize,
              color: variantStyle.text,
            },
            labelStyle,
          ]}
        >
          {icon ? `${icon}  ` : ''}{children}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
});
