import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import Animated, {
  useAnimatedProps,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { RiskLevel } from '../../types';

interface RiskMeterProps {
  score: number; // 0 to 100
  riskLevel: RiskLevel;
  size?: number;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

export const RiskMeter = ({ score, riskLevel, size = 200 }: RiskMeterProps) => {
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * Math.PI; // Semi-circle

  const animatedScore = useSharedValue(0);

  useEffect(() => {
    animatedScore.value = withSpring(score, {
      damping: 15,
      stiffness: 90,
    });
  }, [score, animatedScore]);

  const animatedProps = useAnimatedProps(() => {
    const progress = Math.max(0, Math.min(100, animatedScore.value));
    const strokeDashoffset = circumference - (progress / 100) * circumference;
    return {
      strokeDashoffset,
    };
  });

  const getColor = (level: RiskLevel) => {
    if (level === 'Low') return '#4CAF50';
    if (level === 'Medium') return '#FF9800';
    return '#F44336';
  };

  const currentMeterColor = getColor(riskLevel);

  // SVG Path for semi-circle
  const d = `
    M ${strokeWidth / 2} ${size / 2}
    A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}
  `;

  return (
    <View className="items-center justify-center relative my-4" style={{ height: size / 2 + 20 }}>
      <Svg width={size} height={size / 2 + strokeWidth / 2}>
        {/* Background Track */}
        <Path
          d={d}
          stroke="#E0E0E0"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
        />
        {/* Progress Track */}
        <AnimatedPath
          d={d}
          stroke={currentMeterColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
        />
      </Svg>
      
      {/* Center Text */}
      <View className="absolute bottom-4 items-center">
        <Text className="text-4xl font-extrabold text-[#2D3A4A]">{score}</Text>
        <Text className="text-sm font-bold text-gray-500 uppercase tracking-widest mt-1">Score</Text>
      </View>
    </View>
  );
};
