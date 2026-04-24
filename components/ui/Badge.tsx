import React from 'react';
import { View, Text, ViewStyle } from 'react-native';
import { Colors } from '../../constants/colors';
import { RiskLevel } from '../../types';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  riskLevel?: RiskLevel;
  className?: string;
  style?: ViewStyle;
}

export const Badge = ({ label, variant = 'default', riskLevel, style }: BadgeProps) => {
  let bgColor = Colors.primaryLight;
  let textColor = Colors.primaryDark;

  if (riskLevel) {
    if (riskLevel === 'Low') {
      bgColor = '#E8F5E9';
      textColor = '#2E7D32';
    } else if (riskLevel === 'Medium') {
      bgColor = '#FFF8E1';
      textColor = '#F57F17';
    } else if (riskLevel === 'High') {
      bgColor = '#FFEBEE';
      textColor = '#C62828';
    }
  } else {
    if (variant === 'success') {
      bgColor = '#E8F5E9';
      textColor = '#2E7D32';
    } else if (variant === 'warning') {
      bgColor = '#FFF8E1';
      textColor = '#F57F17';
    } else if (variant === 'danger') {
      bgColor = '#FFEBEE';
      textColor = '#C62828';
    }
  }

  return (
    <View
      style={[
        {
          backgroundColor: bgColor,
          paddingHorizontal: 12,
          paddingVertical: 4,
          borderRadius: 999,
          alignSelf: 'flex-start',
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text style={{ color: textColor, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 }}>
        {label}
      </Text>
    </View>
  );
};
