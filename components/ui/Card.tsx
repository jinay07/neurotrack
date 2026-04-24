import React from 'react';
import { View, ViewProps, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors } from '../../constants/colors';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined' | 'flat';
  bgColor?: string;
  onPress?: () => void;
}

export const Card = ({
  children,
  variant = 'default',
  bgColor = Colors.card,
  style,
  onPress,
  ...rest
}: CardProps) => {
  const isOutlined = variant === 'outlined';
  const isElevated = variant === 'elevated';

  const containerStyle = [
    styles.base,
    {
      backgroundColor: isOutlined ? 'transparent' : bgColor,
      borderWidth: isOutlined ? 2 : variant === 'default' ? 1 : 0,
      borderColor: isOutlined ? '#D1D5DB' : '#F3F4F6',
      shadowColor: isElevated ? Colors.shadow : '#000',
      shadowOffset: { width: 0, height: isElevated ? 6 : 2 },
      shadowOpacity: isElevated ? 0.15 : 0.05,
      shadowRadius: isElevated ? 12 : 4,
      elevation: isElevated ? 8 : 2,
    },
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        style={containerStyle}
        onPress={onPress}
        activeOpacity={0.8}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={containerStyle}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    overflow: 'hidden',
  },
});
