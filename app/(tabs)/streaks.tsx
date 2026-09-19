import { useFocusEffect } from "expo-router/react-navigation";
import { useNavigation, useRouter } from 'expo-router';
import React, { useCallback, useRef, useMemo, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableOpacity,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Text } from '../../components/ui/TextFix';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Polygon, Path, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { useAppStore, calculateStreakAndPoints } from '../../store/useAppStore';

const { width, height } = Dimensions.get('window');
const ITEM_HEIGHT = 300;

// Days that use hexagon icon (milestone days)
const HEXAGON_DAYS = new Set([2, 5, 7, 10, 12, 14, 17, 19, 21, 24, 26, 28]);

function getDaysInCurrentMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

function buildDaysList() {
  const count = getDaysInCurrentMonth();
  const days: Array<{ id: string; dayNum: number; isHexagon: boolean }> = [];
  for (let i = 1; i <= count; i++) {
    days.push({ id: String(i), dayNum: i, isHexagon: HEXAGON_DAYS.has(i) });
  }
  return days;
}

// ─── SVG Components ──────────────────────────────────────────────────────────

function LightningBoltBadge({ size = 180 }: { size?: number }) {
  const s = size;
  return (
    <View style={{ width: s, height: s * 1.11, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={s} height={s * 1.11} viewBox="0 0 180 200">
        <Defs>
          <SvgGradient id="hg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#ffffff" stopOpacity="1" />
            <Stop offset="1" stopColor="#e8eaf6" stopOpacity="1" />
          </SvgGradient>
        </Defs>
        <Polygon points="90,8 170,52 170,148 90,192 10,148 10,52" fill="url(#hg)" stroke="#1a237e" strokeWidth="6" />
        <Path d="M102,30 L68,100 L92,100 L78,170 L112,90 L88,90 Z" fill="#1a237e" opacity="0.15" />
        <Path d="M100,32 L66,102 L90,102 L76,168 L110,88 L86,88 Z" fill="#1a237e" />
      </Svg>
    </View>
  );
}

function SmallLightningBadge() {
  return (
    <View style={styles.smallHexContainer}>
      <Svg width={50} height={55} viewBox="0 0 180 200">
        <Defs>
          <SvgGradient id="hg2" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#ffffff" stopOpacity="1" />
            <Stop offset="1" stopColor="#e8eaf6" stopOpacity="1" />
          </SvgGradient>
        </Defs>
        <Polygon points="90,8 170,52 170,148 90,192 10,148 10,52" fill="url(#hg2)" stroke="#ffffff" strokeWidth="8" />
        <Path d="M100,32 L66,102 L90,102 L76,168 L110,88 L86,88 Z" fill="#1a237e" />
      </Svg>
    </View>
  );
}

function SparkleIcon({ style }: { style?: object }) {
  return (
    <View style={[styles.sparkleStar, style]}>
      <View style={styles.sparkleH} /><View style={styles.sparkleV} />
      <View style={styles.sparkleDiag1} /><View style={styles.sparkleDiag2} />
    </View>
  );
}

function CityScape() {
  const W = width; const H = 160;
  const arcCy = H + 55, arcRx = W * 0.56, arcRy = 72;
  const arcBase = (x: number) => {
    const ratio = Math.min(Math.abs(x - W / 2) / arcRx, 1);
    return arcCy - arcRy * Math.sqrt(1 - ratio * ratio);
  };
  const buildings = [
    { cx: W * 0.01, bw: 44, bh: 95 }, { cx: W * 0.06, bw: 30, bh: 68 },
    { cx: W * 0.13, bw: 38, bh: 82 }, { cx: W * 0.19, bw: 26, bh: 58 },
    { cx: W * 0.25, bw: 34, bh: 70 }, { cx: W * 0.31, bw: 22, bh: 44 },
    { cx: W * 0.38, bw: 28, bh: 38 }, { cx: W * 0.44, bw: 20, bh: 30 },
    { cx: W * 0.50, bw: 26, bh: 28 }, { cx: W * 0.56, bw: 20, bh: 30 },
    { cx: W * 0.62, bw: 28, bh: 38 }, { cx: W * 0.69, bw: 22, bh: 44 },
    { cx: W * 0.75, bw: 34, bh: 70 }, { cx: W * 0.81, bw: 26, bh: 58 },
    { cx: W * 0.87, bw: 38, bh: 82 }, { cx: W * 0.94, bw: 30, bh: 68 },
    { cx: W * 0.99, bw: 44, bh: 95 },
  ];
  const trees = [W * 0.28, W * 0.35, W * 0.65, W * 0.72];
  const clouds = [{ cx: W * 0.12, cy: 28 }, { cx: W * 0.38, cy: 18 }, { cx: W * 0.72, cy: 22 }];
  const bf = 'rgba(55,71,160,0.55)', bf2 = 'rgba(63,81,181,0.35)', tf = 'rgba(70,90,200,0.45)', cf = 'rgba(255,255,255,0.18)';
  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Path d={`M0,${H} L0,${arcBase(0)} ${buildings.map(b => `L${b.cx},${arcBase(b.cx)}`).join(' ')} L${W},${arcBase(W)} L${W},${H} Z`} fill={bf2} />
      {buildings.map((b, i) => { const base = arcBase(b.cx), top = base - b.bh * 0.7, left = b.cx - b.bw * 0.6, bw = b.bw * 1.2; return <Path key={`b${i}`} d={`M${left},${base} L${left},${top} L${left + bw},${top} L${left + bw},${base} Z`} fill={bf2} />; })}
      {buildings.map((b, i) => { const base = arcBase(b.cx), top = base - b.bh, left = b.cx - b.bw / 2; return <Path key={`f${i}`} d={`M${left},${base} L${left},${top} L${left + b.bw},${top} L${left + b.bw},${base} Z`} fill={bf} />; })}
      {trees.map((tx, i) => { const base = arcBase(tx); return <Path key={`t${i}`} d={`M${tx},${base} L${tx},${base - 22} M${tx - 9},${base - 14} Q${tx},${base - 34} ${tx + 9},${base - 14} Z`} stroke={tf} strokeWidth="3" fill={tf} />; })}
      {clouds.map((c, i) => <Path key={`c${i}`} d={`M${c.cx - 18},${c.cy + 8} Q${c.cx - 18},${c.cy - 2} ${c.cx - 8},${c.cy - 2} Q${c.cx - 6},${c.cy - 14} ${c.cx + 4},${c.cy - 12} Q${c.cx + 8},${c.cy - 20} ${c.cx + 18},${c.cy - 14} Q${c.cx + 28},${c.cy - 12} ${c.cx + 24},${c.cy - 2} Q${c.cx + 30},${c.cy} ${c.cx + 28},${c.cy + 8} Z`} fill={cf} />)}
    </Svg>
  );
}

// ─── List Items ───────────────────────────────────────────────────────────────

const LINE_H = 32;
const ICON_AREA = 160; // height reserved for icon
const TEXT_AREA = 80;  // height reserved for text below icon

// StartItem: shows big lightning bolt on blue screen, shrinks to small hex + "Start" label when scrolled
const StartItem = React.memo(({ scrollY }: { scrollY: Animated.Value }) => {
  const idx = 0;
  const centeredAt = 0;
  const iRange = [(idx - 1) * ITEM_HEIGHT, idx * ITEM_HEIGHT, (idx + 1) * ITEM_HEIGHT];

  const scale = scrollY.interpolate({ inputRange: iRange, outputRange: [0.38, 1, 0.38], extrapolate: 'clamp' });
  const blueContentOpacity = scrollY.interpolate({ inputRange: [0, ITEM_HEIGHT * 0.4], outputRange: [1, 0], extrapolate: 'clamp' });
  const smallStateOpacity = scrollY.interpolate({ inputRange: [0, ITEM_HEIGHT * 0.45], outputRange: [0, 1], extrapolate: 'clamp' });

  const itemTranslateY = scrollY.interpolate({
    inputRange: [centeredAt, centeredAt + ITEM_HEIGHT],
    outputRange: [0, 45],
    extrapolate: 'clamp'
  });

  return (
    <Animated.View style={[styles.itemContainer, { transform: [{ translateY: itemTranslateY }] }]}>
      {/* Big blue-screen state */}
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', opacity: blueContentOpacity }]} pointerEvents="none">
        <Animated.View style={{ transform: [{ scale }] }}>
          <LightningBoltBadge size={180} />
        </Animated.View>
        <Text style={styles.restartTitle}>Restart your Streak</Text>
        <Text style={styles.restartSubtitle}>Start tracking again to earn points</Text>
        <TouchableOpacity style={styles.faqButton} activeOpacity={0.85}>
          <Text style={styles.faqText}>FAQ</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Small state (when scrolled) */}
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', opacity: smallStateOpacity }]} pointerEvents="none">
        {/* Line above positioned above the small icon */}
        <Animated.View style={[styles.line, { position: 'absolute', top: 45, opacity: smallStateOpacity }]} />
        
        <View style={{ marginTop: 86, alignItems: 'center' }}>
          <SmallLightningBadge />
          <Text style={[styles.smallLabel, { marginTop: 4, transform: [{ scale: 0.8 }] }]}>Start</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
});

const DayItem = React.memo(({ item, index, scrollY, currentStreak }: {
  item: { id: string; dayNum: number; isHexagon: boolean };
  index: number;
  scrollY: Animated.Value;
  currentStreak: number;
}) => {
  const centeredAt = index * ITEM_HEIGHT;
  const isUnlocked = item.dayNum <= currentStreak;
  const iconName = isUnlocked ? "checkmark-sharp" : "lock-closed";

  const subTextOpacity = scrollY.interpolate({
    inputRange: [centeredAt - 80, centeredAt, centeredAt + 80],
    outputRange: [0, 1, 0], extrapolate: 'clamp',
  });

  // Icon cross-fade: small ↔ big
  const bigIconOpacity = scrollY.interpolate({
    inputRange: [centeredAt - 80, centeredAt, centeredAt + 80],
    outputRange: [0, 1, 0], extrapolate: 'clamp',
  });
  const smallIconOpacity = scrollY.interpolate({
    inputRange: [centeredAt - 80, centeredAt, centeredAt + 80],
    outputRange: [1, 0, 1], extrapolate: 'clamp',
  });

  // Text color crossfade to support useNativeDriver: true
  const whiteTextOpacity = item.dayNum === 1
    ? scrollY.interpolate({ inputRange: [0, ITEM_HEIGHT * 0.4], outputRange: [1, 0], extrapolate: 'clamp' })
    : 0;
  const blackTextOpacity = item.dayNum === 1
    ? scrollY.interpolate({ inputRange: [0, ITEM_HEIGHT * 0.4], outputRange: [0, 1], extrapolate: 'clamp' })
    : 1;

  // Line color crossfade
  const whiteLineOpacity = index <= 1
    ? scrollY.interpolate({ inputRange: [0, ITEM_HEIGHT * 0.6], outputRange: [1, 0], extrapolate: 'clamp' })
    : 0;
  const grayLineOpacity = index <= 1
    ? scrollY.interpolate({ inputRange: [0, ITEM_HEIGHT * 0.6], outputRange: [0, 1], extrapolate: 'clamp' })
    : 1;

  const lineAboveOpacity = scrollY.interpolate({
    inputRange: [centeredAt - ITEM_HEIGHT, centeredAt, centeredAt + ITEM_HEIGHT],
    outputRange: [0, 0, 1], extrapolate: 'clamp',
  });

  const lineBelowOpacity = scrollY.interpolate({
    inputRange: [centeredAt - ITEM_HEIGHT, centeredAt, centeredAt + ITEM_HEIGHT],
    outputRange: [1, 0, 0], extrapolate: 'clamp',
  });

  const itemTranslateY = index === 1
    ? scrollY.interpolate({
        inputRange: [0, centeredAt, centeredAt + ITEM_HEIGHT],
        outputRange: [0, 0, 45], // Day 1 strictly anchors at 0 on blue screen, only moves down when above center
        extrapolate: 'clamp'
      })
    : scrollY.interpolate({
        inputRange: [centeredAt - ITEM_HEIGHT, centeredAt, centeredAt + ITEM_HEIGHT],
        outputRange: [-0, 0, 45],
        extrapolate: 'clamp'
      });

  // Translate text up closer to small icon when uncentered
  const textTranslateY = scrollY.interpolate({
    inputRange: [(index - 1) * ITEM_HEIGHT, centeredAt, (index + 1) * ITEM_HEIGHT],
    outputRange: [-60, 0, -60],
    extrapolate: 'clamp',
  });

  let subText = '';
  if (isUnlocked) {
    subText = item.isHexagon ? `Earned ${item.dayNum} points!` : 'Streak unlocked!';
  } else {
    subText = item.isHexagon
      ? `Earn ${item.dayNum} points on achieving milestone`
      : 'Keep tracking to unlock your streak';
  }

  return (
    <Animated.View style={[styles.itemContainer, { transform: [{ translateY: itemTranslateY }] }]}>
      {/* Line above */}
      <Animated.View style={[styles.lineAbove, { opacity: lineAboveOpacity, backgroundColor: 'transparent' }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 1, opacity: whiteLineOpacity }]} />
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#d0d0d0', borderRadius: 1, opacity: grayLineOpacity }]} />
      </Animated.View>

      {/* Icon area */}
      <View style={styles.iconArea}>
        {item.isHexagon ? (
          <>
            {/* Small hexagon */}
            <Animated.View style={[styles.absoluteCenter, { opacity: smallIconOpacity }]}>
              <View style={styles.smallHexWrap}>
                <Svg width={50} height={55} viewBox="0 0 80 90" style={{ position: 'absolute' }}>
                  <Polygon points="40,5 75,25 75,65 40,85 5,65 5,25" fill="#ffb74d" stroke="#ffffff" strokeWidth="4" />
                </Svg>
                <Ionicons name={iconName} size={18} color="#ffffff" />
              </View>
            </Animated.View>
            {/* Big hexagon */}
            <Animated.View style={[styles.absoluteCenter, { opacity: bigIconOpacity }]}>
              <View style={styles.bigHexWrap}>
                <Svg width={160} height={180} viewBox="0 0 80 90" style={{ position: 'absolute' }}>
                  <Defs>
                    <SvgGradient id={`hxg${item.id}`} x1="0" y1="0" x2="1" y2="1">
                      <Stop offset="0" stopColor="#ffca6b" stopOpacity="1" />
                      <Stop offset="1" stopColor="#f5920a" stopOpacity="1" />
                    </SvgGradient>
                  </Defs>
                  <Polygon points="40,5 75,25 75,65 40,85 5,65 5,25" fill={`url(#hxg${item.id})`} stroke="#ffffff" strokeWidth="2" />
                </Svg>
                <Ionicons name={iconName} size={52} color="#ffffff" />
              </View>
            </Animated.View>
          </>
        ) : (
          <>
            {/* Small circle */}
            <Animated.View style={[styles.absoluteCenter, { opacity: smallIconOpacity }]}>
              <View style={styles.smallCircle}>
                <Ionicons name={iconName} size={18} color="#ffffff" />
              </View>
            </Animated.View>
            {/* Big circle */}
            <Animated.View style={[styles.absoluteCenter, { opacity: bigIconOpacity }]}>
              <LinearGradient colors={['#dde3e8', '#b0bec5']} style={styles.bigCircle}>
                <Ionicons name={iconName} size={58} color="#ffffff" />
              </LinearGradient>
            </Animated.View>
          </>
        )}
      </View>

      {/* Text area */}
      <Animated.View style={[styles.textArea, { transform: [{ translateY: textTranslateY }] }]}>
        <View style={{ width: '100%', alignItems: 'center' }}>
          <Animated.Text style={[styles.dayLabel, { color: '#ffffff', position: 'absolute', opacity: whiteTextOpacity }]}>
            {`Day ${item.dayNum}`}
          </Animated.Text>
          <Animated.Text style={[styles.dayLabel, { color: '#111111', opacity: blackTextOpacity }]}>
            {`Day ${item.dayNum}`}
          </Animated.Text>
        </View>
        <Animated.Text style={[styles.subText, { opacity: subTextOpacity }]}>
          {subText}
        </Animated.Text>
        
        {/* Line below */}
        <Animated.View style={[styles.lineBelow, { opacity: lineBelowOpacity, position: 'absolute', top: 48, backgroundColor: 'transparent' }]}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 1, opacity: whiteLineOpacity }]} />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#d0d0d0', borderRadius: 1, opacity: grayLineOpacity }]} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
});

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function Streaks() {
  const navigation = useNavigation();
  const router = useRouter();
  const scrollY = useRef(new Animated.Value(0)).current;
  const days = useMemo(() => buildDaysList(), []);
  const flatListRef = useRef<any>(null);
  
  const { exerciseLogs } = useAppStore();
  const { streak } = useMemo(() => calculateStreakAndPoints(exerciseLogs), [exerciseLogs]);

  const scrollToTop = () => {
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  useFocusEffect(
    useCallback(() => {
      navigation.getParent()?.setOptions({ tabBarStyle: { display: 'none' } });
      return () => navigation.getParent()?.setOptions({ tabBarStyle: undefined });
    }, [navigation])
  );

  const whiteBgOpacity = scrollY.interpolate({ inputRange: [0, ITEM_HEIGHT * 0.7], outputRange: [0, 1], extrapolate: 'clamp' });
  const blueElOpacity = scrollY.interpolate({ inputRange: [0, ITEM_HEIGHT * 0.45], outputRange: [1, 0], extrapolate: 'clamp' });

  const headerLineOpacity = scrollY.interpolate({ inputRange: [0, ITEM_HEIGHT * 0.5], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient colors={['#7986cb', '#5c6bc0', '#3f51b5']} style={StyleSheet.absoluteFill} start={{ x: 0.3, y: 0 }} end={{ x: 0.7, y: 1 }} />

      {/* Cityscape */}
      <Animated.View style={{ position: 'absolute', bottom: 0, width: '100%', opacity: blueElOpacity }}>
        <CityScape />
      </Animated.View>

      {/* White BG overlay */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#f8f8f8', opacity: whiteBgOpacity }]} />

      {/* Sparkles */}
      <Animated.View style={{ position: 'absolute', width: '100%', height: '100%', opacity: blueElOpacity }} pointerEvents="none">
        <SparkleIcon style={{ position: 'absolute', top: 120, left: width * 0.1 }} />
        <SparkleIcon style={{ position: 'absolute', top: 140, right: width * 0.08 }} />
        <SparkleIcon style={{ position: 'absolute', bottom: 230, left: width * 0.15 }} />
        <SparkleIcon style={{ position: 'absolute', bottom: 210, right: width * 0.12 }} />
        <SparkleIcon style={{ position: 'absolute', top: '45%', left: width * 0.04 }} />
        <SparkleIcon style={{ position: 'absolute', top: '40%', right: width * 0.04 }} />
      </Animated.View>

      {/* Blue-screen title */}
      <Animated.View style={{ position: 'absolute', top: Platform.OS === 'android' ? 100 : 120, width: '100%', alignItems: 'center', opacity: blueElOpacity }} pointerEvents="none">
        <Text style={styles.title}>Welcome to Health Streaks!</Text>
      </Animated.View>

      {/* Header: back + line + info */}
      <View style={[styles.headerWrapper, { top: Platform.OS === 'android' ? 40 : 56 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
          <Animated.View style={{ opacity: blueElOpacity, position: 'absolute' }}>
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#ffffff" />
          </Animated.View>
          <Animated.View style={{ opacity: headerLineOpacity }}>
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#000000" />
          </Animated.View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.headerButton} onPress={scrollToTop}>
          <Animated.View style={{ opacity: blueElOpacity, position: 'absolute' }}>
            <Ionicons name="information-circle-outline" size={26} color="#ffffff" />
          </Animated.View>
          <Animated.View style={{ opacity: headerLineOpacity }}>
            <MaterialCommunityIcons name="chevron-triple-up" size={26} color="#000000" />
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* Scroll list */}
      <Animated.FlatList
        ref={flatListRef}
        data={[{ id: '__start__' }, ...days] as any[]}
        keyExtractor={(item: any) => item.id}
        showsVerticalScrollIndicator={true}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        bounces={false}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: height / 2 - ITEM_HEIGHT / 2,
          paddingBottom: height / 2 - ITEM_HEIGHT / 2,
        }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        renderItem={({ item, index }: { item: any; index: number }) => {
          if (item.id === '__start__') return <StartItem scrollY={scrollY} />;
          return <DayItem item={item} index={index} scrollY={scrollY} currentStreak={streak} />;
        }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const SPARKLE_SIZE = 10;

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerWrapper: {
    position: 'absolute', width: '100%', zIndex: 10,
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 16,
  },
  headerButton: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  title: { color: '#ffffff', fontSize: 22, fontWeight: '500', textAlign: 'center', paddingHorizontal: 20 },

  itemContainer: {
    height: ITEM_HEIGHT, width, alignItems: 'center',
    justifyContent: 'center', overflow: 'visible',
  },
  iconArea: {
    width: 170, height: ICON_AREA,
    alignItems: 'center', justifyContent: 'center',
  },
  absoluteCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  textArea: { width: '100%', alignItems: 'center', paddingTop: 10, minHeight: TEXT_AREA },

  lineAbove: { width: 1, height: 25, borderRadius: 1, marginBottom: -25, marginTop: 25 },
  lineBelow: { width: 1, height: 25, borderRadius: 1, marginTop: -5 },
  line: { width: 1, height: 20, backgroundColor: '#d0d0d0', borderRadius: 1 },

  // Small icons
  smallCircle: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: 'rgba(180,190,210,0.65)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#ffffff',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 6, elevation: 6,
  },
  smallHexWrap: { 
    width: 50, height: 55, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#f5920a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 6, elevation: 6,
  },
  smallHexContainer: { 
    width: 50, height: 55, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 6, elevation: 6,
  },

  // Big icons (centered)
  bigCircle: {
    width: 160, height: 160, borderRadius: 80,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 6, borderColor: '#ffffff',
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18, shadowRadius: 12, elevation: 10,
  },
  bigHexWrap: {
    width: 160, height: 180,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#f5920a', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 10,
  },

  // Labels
  dayLabel: { fontSize: 18, fontWeight: '500', textAlign: 'center', includeFontPadding: false },
  subText: { fontSize: 13, color: '#444', textAlign: 'center', marginTop: 6, paddingHorizontal: 20, includeFontPadding: false },
  smallLabel: { fontSize: 13, fontWeight: '500', color: '#111', marginTop: 4, includeFontPadding: false },

  // Blue-screen elements
  restartTitle: { color: '#ffffff', fontSize: 22, fontWeight: '700', textAlign: 'center', marginTop: 12 },
  restartSubtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 15, textAlign: 'center', marginTop: 6, marginBottom: 24 },
  faqButton: { alignSelf: 'center', backgroundColor: '#ffffff', borderRadius: 30, paddingVertical: 13, paddingHorizontal: 36 },
  faqText: { color: '#3f51b5', fontSize: 16, fontWeight: '600', letterSpacing: 1 },

  // Sparkles
  sparkleStar: { width: SPARKLE_SIZE, height: SPARKLE_SIZE, alignItems: 'center', justifyContent: 'center' },
  sparkleH: { position: 'absolute', width: SPARKLE_SIZE, height: 2, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 1 },
  sparkleV: { position: 'absolute', width: 2, height: SPARKLE_SIZE, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 1 },
  sparkleDiag1: { position: 'absolute', width: 7, height: 1.5, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 1, transform: [{ rotate: '45deg' }] },
  sparkleDiag2: { position: 'absolute', width: 7, height: 1.5, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 1, transform: [{ rotate: '-45deg' }] },
});
