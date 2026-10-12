import { useEffect, useRef, useState, useMemo, useCallback } from 'react';

import {
  Animated,
  Dimensions,
  Easing,
  Platform,
  StatusBar as RNStatusBar,
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
} from 'react-native';
import Reanimated from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAppStore } from '../../store/useAppStore';
import { getDashboardData } from '../../services/firebase/firestore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import BottomSheet, {
  BottomSheetScrollView,
  BottomSheetBackgroundProps,
  TouchableOpacity as BottomSheetTouchableOpacity,
} from '@gorhom/bottom-sheet';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const isSmallScreen = screenWidth < 390;

const categoriesList = [
  { id: 'dyslexia', title: 'Reading', subtitle: 'Reading & Spelling', icon: 'book-open-variant', color: '#E8F5E9', iconColor: '#2E7D32' },
  { id: 'dysgraphia', title: 'Handwriting', subtitle: 'Writing Analysis', icon: 'lead-pencil', color: '#FFF3E0', iconColor: '#EF6C00' },
  { id: 'asd', title: 'Social', subtitle: 'Social Patterns', icon: 'puzzle-outline', color: '#E3F2FD', iconColor: '#1565C0' },
  { id: 'adhd', title: 'Focus', subtitle: 'Focus & Attention', icon: 'lightning-bolt', color: '#FCE4EC', iconColor: '#C2185B' },
];

const CustomBackground = ({ style }: BottomSheetBackgroundProps) => (
  <Reanimated.View style={[style, { borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' }]}>
    <LinearGradient
      colors={['#C8E6E2', '#FFFFFF', '#EDE8F5', '#F0D9E0']}
      locations={[0, 0.4, 0.75, 1]}
      start={{ x: 1, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={{ flex: 1 }}
    />
  </Reanimated.View>
);

export default function DashboardScreen() {
  const {
    user,
    profile,
    recentTests,
    exerciseLogs,
    signupDate,
    setSignupDate,
    selectedInsightsDate,
    setSelectedInsightsDate,
    setRecentTests,
    setExerciseLogs,
    setProfile,
    currentChildId,
    setCurrentChildId,
  } = useAppStore();

  const [showChildSelector, setShowChildSelector] = useState(false);
  const activeChild = profile?.children?.find(c => c.id === currentChildId) || profile?.children?.[0];

  useEffect(() => {
    if (activeChild && activeChild.id !== currentChildId) {
      setCurrentChildId(activeChild.id);
    }
  }, [activeChild, currentChildId]);

  const childLogs = useMemo(() => {
    if (!currentChildId) return exerciseLogs;
    return exerciseLogs.filter(l => l.childId === currentChildId || !l.childId); // fallback to all if no childId
  }, [exerciseLogs, currentChildId]);

  const childTests = useMemo(() => {
    if (!currentChildId) return recentTests;
    return recentTests.filter(t => t.childId === currentChildId || !t.childId);
  }, [recentTests, currentChildId]);

  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // ─── Calendar ────────────────────────────────────────────────────────────
  const todayBase = new Date();
  todayBase.setHours(0, 0, 0, 0);
  const signInBase = signupDate
    ? new Date(signupDate.getFullYear(), signupDate.getMonth(), signupDate.getDate())
    : profile?.createdAt
      ? new Date(new Date(profile.createdAt).getFullYear(), new Date(profile.createdAt).getMonth(), new Date(profile.createdAt).getDate())
      : todayBase;
  const activeSelectedDate = selectedInsightsDate ?? todayBase;

  const [calendarVisible, setCalendarVisible] = useState(false);
  const [pendingDate, setPendingDate] = useState<Date>(new Date(activeSelectedDate));
  const [calMonth, setCalMonth] = useState(activeSelectedDate.getMonth());
  const [calYear, setCalYear] = useState(activeSelectedDate.getFullYear());
  const slideAnim = useRef(new Animated.Value(screenHeight * 0.46)).current;

  const bottomSheetRef = useRef<BottomSheet>(null);
  // Snap point 0 (initial): Android stays exactly as before (screenHeight-310) for normal screens, 
  //                          and reduces to screenHeight-310 for smaller widths to move dashboard slightly down.
  //                          iOS adjusts for its larger status bar.
  // Snap point 1 (max):     Stops just below the "Unlock deep insights" subtitle on both.
  const snapPoints = useMemo(
    () => [
      Platform.OS === 'android' ? screenHeight - (isSmallScreen ? 310 : 310) : screenHeight - (insets.top + 245),
      screenHeight - (insets.top + 75),
    ],
    [insets.top]
  );

  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const formatDisplayDate = (d: Date) => {
    if (d.toDateString() === todayBase.toDateString()) return 'Today';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleOpenCalendar = () => {
    setPendingDate(new Date(activeSelectedDate));
    setCalMonth(activeSelectedDate.getMonth());
    setCalYear(activeSelectedDate.getFullYear());
    setCalendarVisible(true);
    slideAnim.setValue(screenHeight * 0.46);
    Animated.spring(slideAnim, {
      toValue: 0,
      damping: 24,
      stiffness: 180,
      mass: 0.85,
      useNativeDriver: true,
    }).start();
  };

  const handleDone = () => {
    setSelectedInsightsDate(new Date(pendingDate));
    Animated.timing(slideAnim, {
      toValue: screenHeight * 0.46,
      duration: 240,
      easing: Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      setCalendarVisible(false);
    });
  };

  const handleCancel = () => {
    Animated.timing(slideAnim, {
      toValue: screenHeight * 0.46,
      duration: 240,
      easing: Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      setCalendarVisible(false);
    });
  };

  const minMonthDate = new Date(signInBase.getFullYear(), signInBase.getMonth(), 1);
  const prevMonth = () => {
    const previous = new Date(calYear, calMonth - 1, 1);
    if (previous < minMonthDate) return;
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear(y => y - 1);
    } else {
      setCalMonth(m => m - 1);
    }
  };

  const isPrevDisabled =
    calYear < signInBase.getFullYear() ||
    (calYear === signInBase.getFullYear() && calMonth <= signInBase.getMonth());

  const isNextDisabled =
    calYear > todayBase.getFullYear() ||
    (calYear === todayBase.getFullYear() && calMonth >= todayBase.getMonth());

  const nextMonth = () => {
    if (isNextDisabled) return;
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear(y => y + 1);
    } else {
      setCalMonth(m => m + 1);
    }
  };

  const renderDays = () => {
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const firstWeekDay = new Date(calYear, calMonth, 1).getDay();
    const cells: React.ReactElement[] = [];

    for (let i = 0; i < firstWeekDay; i++) {
      cells.push(<View key={`empty-${i}`} style={calStyles.dayCell} />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(calYear, calMonth, day);
      date.setHours(0, 0, 0, 0);

      const isFuture = date > todayBase;
      const isBeforeSignup = date < signInBase;
      const isDisabled = isFuture || isBeforeSignup;
      const isSelected = pendingDate.toDateString() === date.toDateString();
      const isToday = date.toDateString() === todayBase.toDateString();

      cells.push(
        <TouchableOpacity
          key={`day-${day}`}
          style={calStyles.dayCell}
          onPress={() => {
            if (!isDisabled) {
              setPendingDate(new Date(date));
            }
          }}
          disabled={isDisabled}
          activeOpacity={0.7}
        >
          <View
            style={[
              calStyles.dayInner,
              isSelected && calStyles.daySelected,
              !isSelected && isToday && calStyles.dayToday,
            ]}
          >
            <Text
              style={[
                calStyles.dayText,
                isSelected && calStyles.dayTextSelected,
                isDisabled && calStyles.dayTextDisabled,
              ]}
            >
              {day}
            </Text>
          </View>
        </TouchableOpacity>
      );
    }

    return cells;
  };
  // ─────────────────────────────────────────────────────────────────────────

  const selectedDate = activeSelectedDate;
  const todayDateString = selectedDate.toDateString();

  const loadData = async () => {
    if (!user) return;
    try {
      const {
        profile: p,
        recentTests: tests,
        exerciseLogs: logs,
      } = await getDashboardData(user.uid);
      if (p) setProfile(p);
      setRecentTests(tests);
      setExerciseLogs(logs);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);


  useEffect(() => {
    if (profile?.createdAt) {
      const createdAt = new Date(profile.createdAt);
      const normalizedSignupDate = new Date(
        createdAt.getFullYear(),
        createdAt.getMonth(),
        createdAt.getDate()
      );
      setSignupDate(normalizedSignupDate);

      if (!selectedInsightsDate || selectedInsightsDate < normalizedSignupDate || selectedInsightsDate > todayBase) {
        setSelectedInsightsDate(todayBase);
      }
    }
  }, [profile?.createdAt]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const todayLogs = useMemo(
    () => childLogs.filter(l => new Date(l.completedAt).toDateString() === todayDateString),
    [childLogs, todayDateString]
  );

  const overallProgress = useMemo(() => {
    if (todayLogs.length === 0) return 0;
    return Math.min(100, todayLogs.length * 10);
  }, [todayLogs]);

  const catProgressMap = useMemo(() => {
    const disorderMap: Record<string, string> = {
      focus: 'adhd',
      reading: 'dyslexia',
      handwriting: 'dysgraphia',
      social: 'asd',
    };
    return {
      focus: Math.min(100, todayLogs.filter(e => e.disorder === disorderMap.focus).length * 25),
      reading: Math.min(100, todayLogs.filter(e => e.disorder === disorderMap.reading).length * 25),
      handwriting: Math.min(100, todayLogs.filter(e => e.disorder === disorderMap.handwriting).length * 25),
      social: Math.min(100, todayLogs.filter(e => e.disorder === disorderMap.social).length * 25),
    };
  }, [todayLogs]);

  const getCatProgress = (cat: 'focus' | 'reading' | 'handwriting' | 'social') => {
    return catProgressMap[cat] ?? 0;
  };

  const getProgressColor = (v: number) => {
    if (v > 100) return '#C62828';
    if (v > 60) return '#2E7D32';
    return '#FFD600';
  };

  const progressColor = useMemo(() => {
    if (overallProgress > 100) return '#C62828';
    if (overallProgress > 60) return '#2E7D32';
    return '#FFD600';
  }, [overallProgress]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {/* ── Calendar Modal — placed at ROOT level, outside ScrollView ── */}
      <Modal
        visible={calendarVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={handleCancel}
      >
        <View style={calStyles.overlay}>
          <BlurView intensity={3} tint="dark" style={StyleSheet.absoluteFill} />
          {/* Tap outside to dismiss */}
          <TouchableOpacity
            style={calStyles.dismissArea}
            activeOpacity={1}
            onPress={handleCancel}
          />

          <Animated.View
            style={[
              calStyles.sheet,
              { transform: [{ translateY: slideAnim }] },
            ]}
          >
            {/* Month navigation */}
            <View style={calStyles.monthRow}>
              <TouchableOpacity
                onPress={prevMonth}
                disabled={isPrevDisabled}
                hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
                style={calStyles.monthArrowButton}
              >
                <Ionicons
                  name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'}
                  size={22}
                  color={isPrevDisabled ? '#CFCFCF' : '#1A1A1A'}
                />
              </TouchableOpacity>

              <Text style={calStyles.monthLabel}>{MONTH_NAMES[calMonth]}</Text>

              <TouchableOpacity
                onPress={nextMonth}
                disabled={isNextDisabled}
                hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
                style={calStyles.monthArrowButton}
              >
                <Ionicons
                  name="chevron-forward"
                  size={22}
                  color={isNextDisabled ? '#CFCFCF' : '#1A1A1A'}
                />
              </TouchableOpacity>
            </View>

            {/* Weekday headers */}
            <View style={calStyles.weekRow}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
                <View key={`wk-${i}`} style={calStyles.dayCell}>
                  <Text style={calStyles.weekLabel}>{d}</Text>
                </View>
              ))}
            </View>

            {/* Days grid */}
            <View style={calStyles.grid}>{renderDays()}</View>

            {/* Cancel / Done */}
            <View style={calStyles.actionRow}>
              <TouchableOpacity
                style={calStyles.cancelBtn}
                onPress={handleCancel}
                activeOpacity={0.8}
              >
                <Text style={calStyles.cancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={calStyles.doneBtn}
                onPress={handleDone}
                activeOpacity={0.8}
              >
                <Text style={calStyles.doneText}>Done</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
      {/* ─────────────────────────────────────────────────────────────── */}

      {/* Hero Header */}
      <View style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 0,
        overflow: 'hidden',
        backgroundColor: 'transparent',
        height: Platform.OS === 'android' ? (isSmallScreen ? 310 : 330) : insets.top + 270,
      }}>
        <Image
          source={require('../../assets/images/neurotrack-home-hero.png')}
          style={{
            width: '100%',
            height: '100%',
            resizeMode: (isSmallScreen && Platform.OS === 'android') ? 'stretch' : 'cover',
            transform: (isSmallScreen && Platform.OS === 'android') ? [{ scaleX: 1.05 }] : []
          }}
        />
      </View>

      <BottomSheet
        ref={bottomSheetRef}
        index={0}
        snapPoints={snapPoints}
        backgroundComponent={CustomBackground}
        handleIndicatorStyle={{ backgroundColor: 'rgba(0,0,0,0.15)', width: 40 }}
        enableDynamicSizing={false}
        enableOverDrag={false}
        enablePanDownToClose={false}
        topInset={insets.top + 60}
        animateOnMount={false}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingBottom: 120, paddingTop: 2 }}
          showsVerticalScrollIndicator={true}
          bounces={false}
          overScrollMode="never"
          nestedScrollEnabled={true}
          removeClippedSubviews={Platform.OS === 'android'}
          keyboardShouldPersistTaps="handled"
        >
          {/* Profile Row */}
          <View style={styles.profileRow}>
            <BottomSheetTouchableOpacity
              style={styles.avatar}
              onPress={() => router.push('/profile' as any)}
            >
              <MaterialCommunityIcons name="account-outline" size={24} color="#555" />
            </BottomSheetTouchableOpacity>

            <View style={styles.headerRight}>
              {/* Child Selector */}
              <BottomSheetTouchableOpacity
                style={styles.badge}
                onPress={() => setShowChildSelector(true)}
              >
                <MaterialCommunityIcons name="baby-face-outline" size={16} color="#196450" />
                <Text style={styles.badgeText}>{activeChild?.name || 'Child'}</Text>
                <MaterialCommunityIcons name="chevron-down" size={14} color="#196450" style={{ marginLeft: 2 }} />
              </BottomSheetTouchableOpacity>

              {/* Free Plan badge */}
              <View style={styles.badge}>
                <MaterialCommunityIcons name="crown-outline" size={16} color="#196450" />
                <Text style={styles.badgeText}>Free</Text>
              </View>

              {/* Today / date picker button */}
              <BottomSheetTouchableOpacity
                style={styles.badge}
                onPress={handleOpenCalendar}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="calendar" size={16} color="#196450" />
                <Text style={styles.badgeText}>{formatDisplayDate(selectedDate)}</Text>
                <MaterialCommunityIcons
                  name="chevron-down"
                  size={14}
                  color="#196450"
                  style={{ marginLeft: 2 }}
                />
              </BottomSheetTouchableOpacity>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Your Activities</Text>

          {/* Main Activity Card */}
          <View style={styles.mainCard} renderToHardwareTextureAndroid={true}>
            <View style={styles.mainCardHeader}>
              <View style={styles.mainCardIcon}>
                <MaterialCommunityIcons name="brain" size={24} color="#EF6C00" />
              </View>
              <View style={styles.mainCardTitleContainer}>
                <Text style={styles.mainCardTitle}>Daily Exercises</Text>
                <Text style={styles.mainCardSubtitle}>
                  {todayLogs.length} Completed
                </Text>
              </View>
              <BottomSheetTouchableOpacity 
                style={styles.iconBtn}
                onPress={() => router.push('/progress' as any)}
              >
                <MaterialCommunityIcons name="history" size={20} color="#555" />
              </BottomSheetTouchableOpacity>
              <BottomSheetTouchableOpacity
                style={styles.iconBtnFilled}
                onPress={() => router.push('/(tabs)/exercises' as any)}
              >
                <MaterialCommunityIcons name="plus" size={20} color="#fff" />
              </BottomSheetTouchableOpacity>
            </View>

            {/* Overall progress */}
            <View style={{ marginBottom: 20 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={styles.progressLabel}>Overall Progress</Text>
                <Text style={[styles.progressLabel, { color: progressColor, fontWeight: '700' }]}>
                  {overallProgress}%
                </Text>
              </View>
              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${Math.min(100, overallProgress)}%`, backgroundColor: progressColor },
                  ]}
                />
              </View>
            </View>

            {/* Category progress */}
            <View style={styles.progressGrid}>
              {(['focus', 'reading', 'handwriting', 'social'] as const).map(cat => (
                <View key={cat} style={styles.progressCol}>
                  <Text style={styles.progressLabel}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}: {getCatProgress(cat)}%
                  </Text>
                  <View style={styles.progressBarBg}>
                    <View
                      style={[
                        styles.progressBarFill,
                        {
                          width: `${getCatProgress(cat)}%`,
                          backgroundColor: getProgressColor(getCatProgress(cat)),
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>

            <BottomSheetTouchableOpacity
              style={styles.giftBanner}
              onPress={() => router.push('/(tabs)/streaks' as any)}
            >
              <MaterialCommunityIcons name="gift-outline" size={18} color="#196450" />
              <Text style={styles.giftBannerText}>
                Maintain a 2-day streak to earn your first milestone badge!
              </Text>
              <MaterialCommunityIcons name="arrow-right-circle-outline" size={20} color="#196450" />
            </BottomSheetTouchableOpacity>
          </View>

          {/* Categories list */}
          <View style={styles.listContainer} renderToHardwareTextureAndroid={true}>
            {categoriesList.map((cat, idx) => (
              <View key={cat.id}>
                <BottomSheetTouchableOpacity
                  style={styles.listItem}
                  onPress={() => router.push({ pathname: '/(tabs)/tests', params: { highlight: cat.id } } as any)}
                >
                  <View style={[styles.listIconBox, { borderColor: cat.color }]}>
                    <MaterialCommunityIcons
                      name={cat.icon as any}
                      size={20}
                      color={cat.iconColor}
                    />
                  </View>
                  <View style={styles.listTextContainer}>
                    <Text style={styles.listTitle}>{cat.title}</Text>
                    <Text style={styles.listSubtitle}>{cat.subtitle}</Text>
                  </View>
                  <View style={styles.listActionBtn}>
                    <MaterialCommunityIcons name="plus" size={16} color="#555" />
                  </View>
                </BottomSheetTouchableOpacity>
                {idx < categoriesList.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Recent Results</Text>

          {childTests.length === 0 ? (
            <View style={styles.emptyCard} renderToHardwareTextureAndroid={true}>
              <View style={styles.emptyIconGroup}>
                <View
                  style={[
                    styles.emptyCardIcon,
                    {
                      backgroundColor: '#FCE4EC',
                      zIndex: 1,
                      transform: [{ rotate: '-10deg' }, { translateX: 10 }],
                    },
                  ]}
                >
                  <MaterialCommunityIcons name="puzzle-outline" size={28} color="#C2185B" />
                </View>
                <View
                  style={[
                    styles.emptyCardIcon,
                    { backgroundColor: '#FFF3E0', zIndex: 3, transform: [{ scale: 1.1 }] },
                  ]}
                >
                  <MaterialCommunityIcons name="brain" size={32} color="#EF6C00" />
                </View>
                <View
                  style={[
                    styles.emptyCardIcon,
                    {
                      backgroundColor: '#E3F2FD',
                      zIndex: 1,
                      transform: [{ rotate: '10deg' }, { translateX: -10 }],
                    },
                  ]}
                >
                  <MaterialCommunityIcons name="book-open-variant" size={28} color="#1565C0" />
                </View>
              </View>
              <Text style={styles.emptyTitle}>Nothing Tracked Yet!</Text>
              <Text style={styles.emptySubtitle}>
                Take a screening test for your child to get detailed feedback & suggestions.
              </Text>
              <BottomSheetTouchableOpacity
                style={styles.emptyBtn}
                onPress={() => router.push('/(tabs)/tests')}
              >
                <Text style={styles.emptyBtnText}>Screen Now</Text>
              </BottomSheetTouchableOpacity>
            </View>
          ) : (
            childTests.slice(0, 3).map((test, index) => (
              <View key={index} style={styles.resultCard}>
                <View style={styles.resultDetails}>
                  <Text style={styles.resultTitle}>{test.disorder.toUpperCase()}</Text>
                  <Text style={styles.resultDate}>
                    {new Date(test.date).toLocaleDateString()}
                  </Text>
                </View>
                <View
                  style={[
                    styles.riskBadge,
                    {
                      backgroundColor:
                        test.riskLevel === 'High'
                          ? '#FFFBEB' // Amber bg for threshold met
                          : '#E8F5E9', // Green bg for threshold not met
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.riskText,
                      {
                        color:
                          test.riskLevel === 'High'
                            ? '#D97706' // Amber text
                            : '#196450', // Green text
                      },
                    ]}
                  >
                    {test.riskLevel === 'High' ? 'Threshold Met' : 'Threshold Not Met'}
                  </Text>
                </View>
              </View>
            ))
          )}
        </BottomSheetScrollView>
      </BottomSheet>

      {/* Child Selector Modal */}
      <Modal visible={showChildSelector} transparent animationType="slide">
        <View style={styles.childModalOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setShowChildSelector(false)} />
          <View style={styles.childModalContent}>
            <View style={styles.modalDragIndicator} />
            <Text style={styles.modalTitle}>Select Child</Text>
            {(profile?.children || []).map(child => (
              <TouchableOpacity
                key={child.id}
                style={styles.childOption}
                onPress={() => {
                  setCurrentChildId(child.id);
                  setShowChildSelector(false);
                }}
              >
                <View style={styles.childAvatar}>
                  <MaterialCommunityIcons name="baby-face-outline" size={24} color={child.id === currentChildId ? '#196450' : '#777'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.childName, child.id === currentChildId && { color: '#196450', fontWeight: '700' }]}>
                    {child.name}
                  </Text>
                  <Text style={styles.childMeta}>
                    {child.age ? `${child.age} yrs` : 'Age unknown'} • {child.grade ? (/^\d+$/.test(child.grade) ? `Grade ${child.grade}` : child.grade) : 'Grade unknown'}
                  </Text>
                </View>
                {child.id === currentChildId && (
                  <MaterialCommunityIcons name="check" size={20} color="#196450" />
                )}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.manageBtn}
              onPress={() => {
                setShowChildSelector(false);
                router.push('/profile');
              }}
            >
              <Text style={styles.manageBtnText}>Manage Children</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Main Styles ──────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#292831',
  },
  darkHeader: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  promoContent: {
    flex: 1,
    paddingRight: 16,
  },
  promoTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  promoSubtitle: {
    fontSize: 14,
    color: '#D1D1D1',
    lineHeight: 20,
    marginBottom: 16,
  },
  promoButton: {
    backgroundColor: '#E7C873',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  promoButtonText: {
    color: '#292831',
    fontWeight: '700',
    fontSize: 14,
  },
  promoGraphic: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainSheet: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    marginBottom: 20,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EAECEF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F4F1',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CDE5E0',
  },
  badgeText: {
    color: '#196450',
    fontWeight: '700',
    fontSize: 12,
    marginLeft: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  mainCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  mainCardIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFF3E0',
    borderWidth: 2,
    borderColor: '#FFE0B2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainCardTitleContainer: {
    flex: 1,
    marginLeft: 16,
  },
  mainCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  mainCardSubtitle: {
    fontSize: 13,
    color: '#777',
    marginTop: 2,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  iconBtnFilled: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#EF6C00',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  progressGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  progressCol: {
    width: '48%',
    marginBottom: 16,
  },
  progressLabel: {
    fontSize: 12,
    color: '#777',
    fontWeight: '500',
    marginBottom: 6,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: '#F0F0F0',
    borderRadius: 2,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#196450',
    borderRadius: 2,
  },
  giftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9F6',
    padding: 12,
    borderRadius: 12,
  },
  giftBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#196450',
    fontWeight: '600',
    marginLeft: 8,
  },
  listContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  listIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
  },
  listSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  listActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DDD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginLeft: 60,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 20,
  },
  emptyIconGroup: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 24,
    height: 80,
  },
  emptyCardIcon: {
    width: 60,
    height: 70,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111',
    marginBottom: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyBtn: {
    backgroundColor: '#196450',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  emptyBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  resultDetails: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  resultDate: {
    fontSize: 12,
    color: '#888',
  },
  riskBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  riskText: {
    fontSize: 12,
    fontWeight: '700',
  },
  childModalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  childModalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 24,
    minWidth: '100%',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  modalDragIndicator: {
    width: 40,
    height: 5,
    backgroundColor: '#DDD',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 16,
  },
  childOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  childAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  childName: {
    fontSize: 16,
    color: '#111',
    fontWeight: '500',
    marginBottom: 2,
  },
  childMeta: {
    fontSize: 12,
    color: '#888',
  },
  manageBtn: {
    marginTop: 20,
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: '#F0F9F6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#196450',
  },
  manageBtnText: {
    color: '#196450',
    fontWeight: '700',
    fontSize: 14,
  }
});

// ─── Calendar Styles ──────────────────────────────────────────────────────────
const calStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 85,
  },
  monthArrowButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
  },
  monthLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekLabel: {
    fontSize: 14,
    fontWeight: '400',
    color: '#111',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 30,
  },
  dayCell: {
    width: '14.2857%',
    alignItems: 'center',
    marginBottom: 12,
  },
  dayInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daySelected: {
    backgroundColor: '#196450',
  },
  dayToday: {
    backgroundColor: '#C8E0DA',
  },
  dayText: {
    fontSize: 16,
    color: '#111',
    fontWeight: '400',
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dayTextDisabled: {
    color: '#D2D2D2',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 17,
    borderRadius: 14,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#196450',
  },
  doneBtn: {
    flex: 1,
    paddingVertical: 17,
    borderRadius: 14,
    backgroundColor: '#196450',
    alignItems: 'center',
  },
  doneText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
