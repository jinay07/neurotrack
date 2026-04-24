import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, TouchableOpacityProps, View, StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';

interface ButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  className?: string;
}

export const Button = ({
  label,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  icon,
  iconPosition = 'left',
  style,
  ...rest
}: ButtonProps) => {
  const bgColor = {
    primary: Colors.primary,
    secondary: Colors.secondary,
    accent: Colors.accent,
    outline: 'transparent',
    ghost: 'transparent',
  }[variant];

  const paddingVertical = { sm: 8, md: 14, lg: 16 }[size];
  const paddingHorizontal = { sm: 16, md: 24, lg: 32 }[size];
  const fontSize = { sm: 14, md: 16, lg: 18 }[size];

  const textColor = (variant === 'outline' || variant === 'ghost') ? Colors.primary : '#fff';
  const borderColor = variant === 'outline' ? Colors.primary : 'transparent';

  return (
    <TouchableOpacity
      style={[
        styles.base,
        {
          backgroundColor: bgColor,
          paddingVertical,
          paddingHorizontal,
          borderColor,
          borderWidth: variant === 'outline' ? 2 : 0,
          opacity: (disabled || isLoading) ? 0.5 : 1,
        },
        style,
      ]}
      disabled={disabled || isLoading}
      activeOpacity={0.8}
      {...rest}
    >
      {isLoading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon && iconPosition === 'left' && <View style={{ marginRight: 8 }}>{icon}</View>}
          <Text style={[styles.label, { color: textColor, fontSize }]}>
            {label}
          </Text>
          {icon && iconPosition === 'right' && <View style={{ marginLeft: 8 }}>{icon}</View>}
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  label: {
    fontWeight: '700',
  },
});
