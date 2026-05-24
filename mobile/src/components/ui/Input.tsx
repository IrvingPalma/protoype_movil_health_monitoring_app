import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { TextInput, Text, HelperText } from 'react-native-paper';

interface InputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  icon?: string;
  style?: StyleProp<ViewStyle>;
  returnKeyType?: 'done' | 'next' | 'send' | 'search';
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
}

export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  disabled = false,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoCorrect = true,
  multiline = false,
  numberOfLines = 1,
  icon,
  style,
  returnKeyType,
  onSubmitEditing,
  autoFocus = false,
}: InputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = secureTextEntry;

  return (
    <View style={[styles.container, style]}>
      <TextInput
        label={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        mode="outlined"
        disabled={disabled}
        secureTextEntry={isPassword && !showPassword}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        multiline={multiline}
        numberOfLines={multiline ? numberOfLines : undefined}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        autoFocus={autoFocus}
        error={!!error}
        style={styles.input}
        contentStyle={[
          styles.inputContent,
          multiline && styles.multilineContent,
        ]}
        outlineStyle={[
          styles.outline,
          !!error && styles.outlineError,
        ]}
        left={
          icon ? (
            <TextInput.Icon icon={icon} size={26} />
          ) : undefined
        }
        right={
          isPassword ? (
            <TextInput.Icon
              icon={showPassword ? 'eye-off' : 'eye'}
              size={26}
              onPress={() => setShowPassword((v) => !v)}
            />
          ) : undefined
        }
        theme={{
          colors: {
            primary: error ? '#E74C3C' : '#4A90D9',
          },
        }}
      />

      {/* Error message */}
      {error ? (
        <HelperText type="error" style={styles.errorText}>
          ⚠ {error}
        </HelperText>
      ) : helperText ? (
        <HelperText type="info" style={styles.helperText}>
          {helperText}
        </HelperText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#FFFFFF',
    fontSize: 18,
  },
  inputContent: {
    fontSize: 18,
    paddingVertical: 8,
    color: '#1A1A2E',
    minHeight: 56,
  },
  multilineContent: {
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  outline: {
    borderRadius: 12,
    borderWidth: 2,
  },
  outlineError: {
    borderColor: '#E74C3C',
  },
  errorText: {
    fontSize: 14,
    color: '#E74C3C',
    fontWeight: '500',
  },
  helperText: {
    fontSize: 13,
    color: '#7F8C8D',
  },
});
