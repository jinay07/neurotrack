import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { Colors } from '../../constants/colors';

interface ProgressBarProps {
  progress: number; // 0 to 100
  height?: number;
  color?: string;
  bgColor?: string;
  showText?: boolean;
  className?: string;
  style?: object;
}

export const ProgressBar = ({
  progress,
  height = 12,
  color = Colors.primary,
  bgColor = Colors.border,
  showText = false,
  style,
}: ProgressBarProps) => {
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withSpring(progress, {
      damping: 20,
      stiffness: 90,
    });
  }, [progress]);

  const progressStyle = useAnimatedStyle(() => {
    return {
      width: `${animatedProgress.value}%`,
      backgroundColor: color,
    };
  });

  return (
    <View style={style}>
      {showText && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: '#6B7280' }}>Progress</Text>
          <Text style={{ fontSize: 13, fontWeight: '700', color }}>{Math.round(progress)}%</Text>
        </View>
      )}
      <View
        style={{
          width: '100%',
          borderRadius: 999,
          overflow: 'hidden',
          height,
          backgroundColor: bgColor,
          flexDirection: 'row',
        }}
      >
        <Animated.View style={[{ height: '100%', borderRadius: 999 }, progressStyle]} />
      </View>
    </View>
  );
};
