import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { ScrollView as RNScrollView } from 'react-native';

const HERO_TOP_FADE_RATIO = 0.22;
const HERO_TRANSLATE_RATIO = 0.5;
const HERO_BADGE_OFFSET = 110;
const PEEK_SIZE = 90;

type DayData = {
  day: number;
  completed: boolean;
  isToday: boolean;
  progress: number;
  milestone: boolean;
};

function getDaysInMonth(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

function isMilestone(day: number) {
  return day === 2 || day === 5 || day % 7 === 0 || (day > 7 && day % 5 === 0);
}

function buildMonthData(): DayData[] {
  const now = new Date();
  const totalDays = getDaysInMonth(now);
  const today = now.getDate();

  return Array.from({ length: totalDays }, (_, index) => {
    const day = index + 1;
    return {
      day,
      completed: day < today,
      isToday: day === today,
      progress: day < today ? 100 : day === today ? 45 : 0,
      milestone: isMilestone(day),
    };
  });
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

const Sparkle = ({ size, style }: { size: number; style?: object }) => (
  <View style={[styles.sparkleBox, { width: size, height: size }, style]}>
    <View style={[styles.sparkleStroke, { width: size * 0.12, height: size }]} />
    <View style={[styles.sparkleStroke, { width: size, height: size * 0.12 }]} />
    <View
      style={[
        styles.sparkleDiagonal,
        {
          width: size * 0.1,
          height: size * 0.75,
          transform: [{ rotate: '45deg' }],
        },
      ]}
    />
    <View
      style={[
        styles.sparkleDiagonal,
        {
          width: size * 0.1,
          height: size * 0.75,
          transform: [{ rotate: '-45deg' }],
        },
      ]}
    />
  </View>
);

const LightningIcon = ({ size = 24, color = '#203A9D' }: { size?: number; color?: string }) => (
  <View style={{ width: size, height: size * 1.35, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: 0,
        height: 0,
        borderLeftWidth: size * 0.38,
        borderRightWidth: size * 0.14,
        borderBottomWidth: size * 0.62,
        borderStyle: 'solid',
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: color,
        marginBottom: -size * 0.06,
      }}
    />
    <View
      style={{
        width: 0,
        height: 0,
        borderLeftWidth: size * 0.14,
        borderRightWidth: size * 0.38,
        borderTopWidth: size * 0.62,
        borderStyle: 'solid',
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: color,
      }}
    />
  </View>
);

const LockIcon = ({ size = 24, color = '#fff' }: { size?: number; color?: string }) => (
  <View style={{ width: size, height: size * 1.15, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.55,
        height: size * 0.45,
        borderTopLeftRadius: size * 0.28,
        borderTopRightRadius: size * 0.28,
        borderWidth: size * 0.12,
        borderColor: color,
        borderBottomWidth: 0,
        marginBottom: -size * 0.04,
      }}
    />
    <View
      style={{
        width: size * 0.88,
        height: size * 0.62,
        backgroundColor: color,
        borderRadius: size * 0.1,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.18,
          height: size * 0.18,
          borderRadius: size * 0.09,
          backgroundColor: 'rgba(0,0,0,0.22)',
        }}
      />
    </View>
  </View>
);

const HexShape = ({
  size,
  fillColor,
  borderColor,
  children,
}: {
  size: number;
  fillColor: string;
  borderColor?: string;
  children?: React.ReactNode;
}) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {borderColor ? (
      <>
        <View style={{ position: 'absolute', width: size + 7, height: (size + 7) * 0.58, backgroundColor: borderColor }} />
        <View style={{ position: 'absolute', width: (size + 7) * 0.866, height: (size + 7) * 0.866, backgroundColor: borderColor, transform: [{ rotate: '30deg' }], borderRadius: 5 }} />
        <View style={{ position: 'absolute', width: (size + 7) * 0.866, height: (size + 7) * 0.866, backgroundColor: borderColor, transform: [{ rotate: '-30deg' }], borderRadius: 5 }} />
      </>
    ) : null}

    <View style={{ position: 'absolute', width: size, height: size * 0.58, backgroundColor: fillColor }} />
    <View style={{ position: 'absolute', width: size * 0.866, height: size * 0.866, backgroundColor: fillColor, transform: [{ rotate: '30deg' }], borderRadius: 4 }} />
    <View style={{ position: 'absolute', width: size * 0.866, height: size * 0.866, backgroundColor: fillColor, transform: [{ rotate: '-30deg' }], borderRadius: 4 }} />

    <View style={{ zIndex: 10 }}>{children}</View>
  </View>
);

const CityBuildings = () => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', height: 110 }}>
    {[32, 25, 40, 28, 48, 35, 26, 42, 30, 22, 38].map((h, i) => (
      <View
        key={i}
        style={{
          width: i === 4 ? 50 : 30,
          height: h,
          backgroundColor: 'rgba(255,255,255,0.16)',
          marginHorizontal: 2,
          borderTopLeftRadius: 3,
          borderTopRightRadius: 3,
          alignSelf: 'flex-end',
        }}
      />
    ))}
    <View style={{ position: 'absolute', bottom: -4, left: 18 }}>
      <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.18)' }} />
      <View style={{ width: 2, height: 8, backgroundColor: 'rgba(255,255,255,0.18)', alignSelf: 'center' }} />
    </View>
    <View style={{ position: 'absolute', bottom: -4, right: 24 }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.18)' }} />
      <View style={{ width: 2, height: 10, backgroundColor: 'rgba(255,255,255,0.18)', alignSelf: 'center' }} />
    </View>
  </View>
);

const StartBadge = () => (
  <View style={{ alignItems: 'center', paddingTop: 18, paddingBottom: 6 }}>
    <HexShape size={66} fillColor="#FFFFFF" borderColor="#3949AB">
      <LightningIcon size={22} color="#3949AB" />
    </HexShape>
    <Text style={styles.startLabel}>Start</Text>
  </View>
);

const HeroSection = ({ scrollY, height }: { scrollY: Animated.Value; height: number }) => {
  const opacity = scrollY.interpolate({
    inputRange: [0, height * HERO_TOP_FADE_RATIO],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const translateY = scrollY.interpolate({
    inputRange: [0, height * HERO_TRANSLATE_RATIO],
    outputRange: [0, -45],
    extrapolate: 'clamp',
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#5C6BC0' }]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#3949AB', opacity: 0.48 }]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#22338D', opacity: 0.18 }]} />

      <Animated.View style={{ flex: 1, alignItems: 'center', paddingTop: 96, opacity, transform: [{ translateY }] }}>
        <Text style={styles.heroTitle}>Welcome to Health Streaks!</Text>

        <View style={styles.heroBadgeWrap}>
          <View style={styles.heroBadgeGlow} />
          <HexShape size={168} fillColor="#FFFFFF" borderColor="#203A9D">
            <View style={{ marginTop: 4 }}>
              <LightningIcon size={54} color="#203A9D" />
            </View>
          </HexShape>
        </View>

        <Text style={styles.heroTitle2}>Restart your Streak</Text>
        <Text style={styles.heroBody}>Start tracking again to earn points</Text>

        <Pressable style={styles.faqButton} android_ripple={{ color: 'rgba(57,73,171,0.12)' }}>
          <Text style={styles.faqText}>FAQ</Text>
        </Pressable>
      </Animated.View>

      <Sparkle size={16} style={{ position: 'absolute', top: 220, left: 50 }} />
      <Sparkle size={20} style={{ position: 'absolute', top: 215, right: 45 }} />
      <Sparkle size={12} style={{ position: 'absolute', top: 320, left: 35 }} />
      <Sparkle size={14} style={{ position: 'absolute', top: 360, right: 38 }} />
      <Sparkle size={10} style={{ position: 'absolute', top: 290, left: 100 }} />
      <Sparkle size={12} style={{ position: 'absolute', top: 295, right: 95 }} />

      <View style={{ position: 'absolute', bottom: 180, left: 30, width: 50, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.18)' }} />
      <View style={{ position: 'absolute', bottom: 187, left: 55, width: 30, height: 16, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.18)' }} />
      <View style={{ position: 'absolute', bottom: 178, right: 60, width: 40, height: 18, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.18)' }} />

      <View style={{ position: 'absolute', bottom: 70, left: 0, right: 0 }}>
        <CityBuildings />
      </View>

      <View style={styles.heroDay1Wrap}>
        <View style={styles.heroLockCircle}>
          <LockIcon size={22} color="#FFFFFF" />
        </View>
        <Text style={styles.heroDay1Text}>Day 1</Text>
      </View>

      <View style={styles.heroBottomLine} />
    </View>
  );
};

const DayNode = ({
  day,
  active,
  nodeHeight,
}: {
  day: number;
  active: boolean;
  nodeHeight: number;
}) => {
  const milestone = isMilestone(day);
  const animValue = useRef(new Animated.Value(active ? 1 : 0)).current;
  const subtitleOpacity = useRef(new Animated.Value(active ? 1 : 0)).current;
  const prevActive = useRef(active);

  useEffect(() => {
    if (prevActive.current === active) return;
    prevActive.current = active;

    if (active) {
      Animated.spring(animValue, {
        toValue: 1,
        useNativeDriver: true,
        tension: 55,
        friction: 7,
      }).start();

      subtitleOpacity.setValue(0);
      const timer = setTimeout(() => {
        Animated.timing(subtitleOpacity, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      }, 340);

      return () => clearTimeout(timer);
    }

    Animated.spring(animValue, {
      toValue: 0,
      useNativeDriver: true,
      tension: 70,
      friction: 8,
    }).start();
    subtitleOpacity.setValue(0);
  }, [active, animValue, subtitleOpacity]);

  const LARGE = milestone ? 152 : 165;
  const SMALL = milestone ? 50 : 46;
  const scale = animValue.interpolate({ inputRange: [0, 1], outputRange: [SMALL / LARGE, 1] });
  const labelScale = animValue.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.35] });
  const labelTranslateY = animValue.interpolate({ inputRange: [0, 1], outputRange: [0, 7] });

  const subtitle = milestone
    ? `Earn ${day} points on achieving milestone`
    : 'Keep tracking to unlock your streak';

  return (
    <View style={[styles.nodeWrap, { height: nodeHeight }]}>
      <Animated.View style={{ transform: [{ scale }], alignItems: 'center', justifyContent: 'center' }}>
        {milestone ? (
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            {active ? <View style={styles.orangeGlow} /> : null}
            <HexShape size={LARGE} fillColor={active ? '#F5A623' : '#C8A84B'}>
              <LockIcon size={LARGE * 0.34} color="#FFFFFF" />
            </HexShape>
          </View>
        ) : (
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            {active ? <View style={styles.greyGlow} /> : null}
            <View style={[styles.lockCircle, { width: LARGE, height: LARGE, borderRadius: LARGE / 2, backgroundColor: active ? '#9E9E9E' : '#B0BEC5' }]}>
              <LockIcon size={LARGE * 0.37} color="#FFFFFF" />
            </View>
          </View>
        )}
      </Animated.View>

      <Animated.Text
        style={[
          styles.dayLabel,
          active && styles.dayLabelFocused,
          {
            transform: [{ scale: labelScale }, { translateY: labelTranslateY }],
            opacity: active ? 1 : 0.9,
          },
        ]}
      >
        Day {day}
      </Animated.Text>

      {active ? (
        <Animated.Text style={[styles.daySubtitle, { opacity: subtitleOpacity }]}>
          {subtitle}
        </Animated.Text>
      ) : null}
    </View>
  );
};

const TopChrome = ({ scrollY, height }: { scrollY: Animated.Value; height: number }) => {
  const heroOpacity = scrollY.interpolate({
    inputRange: [0, height * HERO_TOP_FADE_RATIO],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const timelineOpacity = scrollY.interpolate({
    inputRange: [height * 0.65, height],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.chromeLayer, { opacity: heroOpacity }]}>
        <View style={styles.chromeLeft}>
          <View style={[styles.backArrow, styles.backArrowLight]} />
        </View>
        <View style={styles.chromeRight}>
          <View style={[styles.infoRing, styles.infoRingLight]}>
            <Text style={[styles.infoText, styles.infoTextLight]}>i</Text>
          </View>
        </View>
      </Animated.View>

      <Animated.View style={[styles.chromeLayer, { opacity: timelineOpacity }]}>
        <View style={styles.chromeLeft}>
          <View style={styles.backArrow} />
        </View>
        <View style={styles.chromeRight}>
          <View style={styles.infoRing}>
            <Text style={styles.infoText}>i</Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

export default function StreaksScreen() {
  const { height } = useWindowDimensions();
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<RNScrollView | null>(null);
  const [activeDay, setActiveDay] = useState<number | null>(null);

  const days = useMemo(() => buildMonthData(), []);
  const nodeHeight = Math.max(1, height - PEEK_SIZE * 2);

  const onScroll = useCallback(
    (e: any) => {
      const y = e.nativeEvent.contentOffset.y;
      const pastHero = y - height;

      if (pastHero < 0) {
        setActiveDay(null);
        return;
      }

      const relY = pastHero + height / 2 - HERO_BADGE_OFFSET;
      const idx = Math.round(relY / nodeHeight);
      const day = clamp(idx + 1, 1, days.length);
      setActiveDay(day);
    },
    [days.length, height, nodeHeight]
  );

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <SafeAreaView style={styles.safeArea}>
        <TopChrome scrollY={scrollY} height={height} />
        <Animated.ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            {
              useNativeDriver: false,
              listener: onScroll,
            }
          )}
        >
          <View style={{ height }}>
            <HeroSection scrollY={scrollY} height={height} />
          </View>

          <View style={styles.timelineWrap}>
            <StartBadge />
            <View style={styles.connector} />

            {days.map((item) => (
              <View key={item.day} style={{ alignItems: 'center' }}>
                <DayNode day={item.day} active={activeDay === item.day} nodeHeight={nodeHeight} />
                {item.day < days.length ? <View style={styles.connector} /> : null}
              </View>
            ))}

            <View style={{ height: height * 0.5 }} />
          </View>
        </Animated.ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#5C6BC0',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#5C6BC0',
  },

  // top chrome
  chromeLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 50,
  },
  chromeLeft: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 10 : 4,
    left: 12,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chromeRight: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 10 : 4,
    right: 12,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrowLight: {
    borderColor: '#FFFFFF',
  },
  infoRingLight: {
    borderColor: 'rgba(255,255,255,0.9)',
  },
  infoTextLight: {
    color: '#FFFFFF',
  },
  backArrow: {
    width: 12,
    height: 12,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
    marginLeft: 3,
  },
  infoRing: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    marginTop: -1,
  },

  // hero
  heroTitle: {
    fontSize: 22,
    fontWeight: '400',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  heroBadgeWrap: {
    marginTop: 44,
    marginBottom: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadgeGlow: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroTitle2: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  heroBody: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.82)',
    textAlign: 'center',
    marginTop: 6,
  },
  faqButton: {
    marginTop: 22,
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    paddingHorizontal: 52,
    paddingVertical: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  faqText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3949AB',
    letterSpacing: 1.5,
  },
  heroDay1Wrap: {
    position: 'absolute',
    bottom: 56,
    alignSelf: 'center',
    alignItems: 'center',
  },
  heroLockCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(150,160,210,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroDay1Text: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    marginTop: 6,
  },
  heroBottomLine: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    width: 1.5,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },

  // timeline
  timelineWrap: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  startLabel: {
    fontSize: 14,
    color: '#555555',
    marginTop: 8,
    fontWeight: '400',
  },
  connector: {
    width: 1.5,
    height: 24,
    backgroundColor: '#E0E0E0',
  },
  nodeWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayLabel: {
    fontSize: 14,
    color: '#999999',
    marginTop: 10,
    fontWeight: '400',
    textAlign: 'center',
  },
  dayLabelFocused: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A1A',
    marginTop: 18,
  },
  daySubtitle: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 50,
    lineHeight: 21,
  },
  lockCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#808080',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  orangeGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(245,166,35,0.18)',
  },
  greyGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(176,190,197,0.22)',
  },

  // hero sparkles
  sparkleBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkleStroke: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: 2,
  },
  sparkleDiagonal: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.45)',
    borderRadius: 2,
  },
});
