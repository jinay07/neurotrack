import { useEffect, useRef, useState } from 'react';
import { Platform, 
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Animated,
 } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppStore } from '../../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../services/firebase/init';
import {
  updateQuestionnaireProgress,
  completeQuestionnaire,
  checkAndUpdateMainAssessmentStatus,
} from '../../../services/firebase/assessment';
import { SWAN_ITEMS, SWAN_RESPONSE_OPTIONS } from '../../../constants/swanData';

const TOTAL = 18;
const GREEN = '#196450';

// Per-option: animated scale ref per item × 7 options
function useOptionScaleAnims() {
  return useRef(SWAN_RESPONSE_OPTIONS.map(() => new Animated.Value(1))).current;
}

export default function SWANQuestionnaireScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const { assessmentId, informant } = useLocalSearchParams<{
    assessmentId: string;
    informant: 'parent' | 'teacher';
  }>();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<Record<number, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [mainInformantType, setMainInformantType] = useState('');

  // — Slide / fade for question+options block
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  // — Stagger per option (translateX)
  const optionAnims = useRef(SWAN_RESPONSE_OPTIONS.map(() => new Animated.Value(0))).current;
  // — Per-option scale for tap bounce
  const optionScales = useOptionScaleAnims();
  // — Progress bar (width %)
  const progressAnim = useRef(new Animated.Value(0)).current;
  // — Question card entrance scale
  const cardScaleAnim = useRef(new Animated.Value(0.96)).current;

  /* ── Animations ─────────────────────────────────────────────────── */
  const animateIn = (fromRight = true) => {
    const dir = fromRight ? 48 : -48;
    slideAnim.setValue(dir);
    fadeAnim.setValue(0);
    cardScaleAnim.setValue(0.94);
    optionAnims.forEach((a) => a.setValue(dir * 0.5));

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 160, friction: 12, useNativeDriver: true }),
      Animated.spring(cardScaleAnim, { toValue: 1, tension: 100, friction: 8, useNativeDriver: true }),
      Animated.stagger(
        30,
        optionAnims.map((a) =>
          Animated.spring(a, { toValue: 0, tension: 130, friction: 10, useNativeDriver: true })
        )
      ),
    ]).start();
  };

  const animateProgress = (idx: number) => {
    Animated.spring(progressAnim, {
      toValue: (idx + 1) / TOTAL,
      tension: 80,
      friction: 10,
      useNativeDriver: false,
    }).start();
  };

  const bounceTap = (scaleAnim: Animated.Value) => {
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 0.94, tension: 300, friction: 10, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
  };

  /* ── Load saved responses ────────────────────────────────────────── */
  useEffect(() => {
    if (!user || !assessmentId || !informant) return;
    (async () => {
      try {
        const aSnap = await getDoc(doc(db, 'users', user.uid, 'assessments', assessmentId));
        if (aSnap.exists()) setMainInformantType(aSnap.data().informantType);

        const iSnap = await getDoc(
          doc(db, 'users', user.uid, 'assessments', assessmentId, 'informants', informant)
        );
        if (iSnap.exists()) {
          const saved = iSnap.data().questionnaire?.responses ?? {};
          setResponses(saved);
          let first = 0;
          for (let i = 0; i < SWAN_ITEMS.length; i++) {
            if (saved[SWAN_ITEMS[i].id] === undefined) { first = i; break; }
            first = SWAN_ITEMS.length - 1;
          }
          setCurrentIndex(first);
          animateProgress(first);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
        animateIn(true);
      }
    })();
  }, []);

  /* ── Navigation ─────────────────────────────────────────────────── */
  const navigateTo = async (newIdx: number) => {
    const forward = newIdx > currentIndex;
    await new Promise<void>((resolve) => {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: forward ? -32 : 32, duration: 120, useNativeDriver: true }),
      ]).start(() => resolve());
    });
    setCurrentIndex(newIdx);
    animateProgress(newIdx);
    animateIn(forward);
  };

  /* ── Handlers ───────────────────────────────────────────────────── */
  const currentItem = SWAN_ITEMS[currentIndex];
  const hasResponse = responses[currentItem?.id] !== undefined;
  const answeredCount = Object.keys(responses).length;

  const handleSelect = (value: number, scaleAnim: Animated.Value) => {
    bounceTap(scaleAnim);
    setResponses((prev) => ({ ...prev, [currentItem.id]: value }));
  };

  const handleBack = () => {
    if (currentIndex > 0) navigateTo(currentIndex - 1);
    else router.back();
  };

  const handleNext = async () => {
    if (!hasResponse) return;
    if (user && assessmentId && informant) {
      updateQuestionnaireProgress(user.uid, assessmentId, informant, responses).catch(console.error);
    }
    if (currentIndex < SWAN_ITEMS.length - 1) await navigateTo(currentIndex + 1);
    else await handleFinish();
  };

  const handleFinish = async () => {
    if (!user || !assessmentId || !informant) return;
    if (answeredCount < 18) {
      Alert.alert('Incomplete', 'Please answer all 18 questions before finishing.');
      return;
    }
    setIsSaving(true);
    try {
      let ia = 0, ha = 0;
      for (let i = 1; i <= 9; i++) ia += responses[i] ?? 0;
      for (let i = 10; i <= 18; i++) ha += responses[i] ?? 0;
      await completeQuestionnaire(user.uid, assessmentId, informant, responses, {
        inattentionAverage: ia / 9,
        hyperactivityImpulsivityAverage: ha / 9,
        combinedAverage: (ia + ha) / 18,
      });
      await checkAndUpdateMainAssessmentStatus(user.uid, assessmentId);
      if (mainInformantType === 'parent+teacher' && informant === 'parent') {
        router.push({ pathname: '/tests/adhd/intermediate', params: { assessmentId } } as any);
        setIsSaving(false);
      } else {
        router.replace({ pathname: '/tests/adhd/completion', params: { assessmentId } } as any);
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save.');
      setIsSaving(false);
    }
  };

  if (isLoading || !currentItem) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={GREEN} />
      </View>
    );
  }

  const isLast = currentIndex === SWAN_ITEMS.length - 1;
  const isInattention = currentItem.domain === 'inattention';

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* ── Header ── identical nav structure as adhd.tsx ─────────── */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <TouchableOpacity
            onPress={handleBack}
            style={styles.navBackBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>SWAN Questionnaire</Text>
          <View style={styles.navSpacer} />
        </View>

        {/* Animated progress bar */}
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>

        {/* Counter row */}
        <View style={styles.counterRow}>
          <View style={styles.counterLeft}>
            <View style={[styles.domainDot, { backgroundColor: isInattention ? GREEN : '#C47E4E' }]} />
            <Text style={styles.counterSub}>
              {isInattention ? 'Inattention' : 'Hyperactivity / Impulsivity'}
            </Text>
          </View>
          <Text style={styles.counterText}>{currentIndex + 1} / {TOTAL}</Text>
        </View>
      </View>

      {/* ── Body ──────────────────────────────────────────────────── */}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={true}
      >
        {/* Question card with entrance scale */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateX: slideAnim }, { scale: cardScaleAnim }],
          }}
        >
          <View style={styles.questionCard}>
            {/* Soft lead-in label — tells the user exactly what they're rating */}
            <Text style={styles.questionPrompt}>
              Compared to other children the same age, how well does this child do the following:
            </Text>
            {/* The SWAN item completes the sentence */}
            <Text style={styles.questionSentence}>{currentItem.text}</Text>
          </View>
        </Animated.View>

        {/* Scale hint */}
        <View style={styles.scaleHint}>
          <Text style={styles.scaleHintText}>Far Below average</Text>
          <View style={styles.scaleHintLine} />
          <Text style={styles.scaleHintText}>Far Above average</Text>
        </View>

        {/* Options — each has its own scale anim for tap bounce */}
        <Animated.View style={{ opacity: fadeAnim }}>
          {SWAN_RESPONSE_OPTIONS.map((option, idx) => {
            const isSelected = responses[currentItem.id] === option.value;
            const scaleAnim = optionScales[idx];
            return (
              <Animated.View
                key={option.value}
                style={{
                  transform: [
                    { translateX: optionAnims[idx] },
                    { scale: scaleAnim },
                  ],
                  marginBottom: 10,
                }}
              >
                <TouchableOpacity
                  style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                  onPress={() => handleSelect(option.value, scaleAnim)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                  <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </Animated.View>

        {/* Attribution */}
        <Text style={styles.attribution}>
          SWAN — SickKids Parent/Teacher Version. Derived from the SWAN Rating Scale by James M. Swanson, Ph.D.
        </Text>
      </ScrollView>

      {/* ── Footer ────────────────────────────────────────────────── */}
      <View style={[styles.footer, { paddingBottom: insets.bottom || 24 }]}>
        {!hasResponse && (
          <Text style={styles.footerHint}>Tap an option above to continue</Text>
        )}
        <View style={styles.cardShadow}>
          <TouchableOpacity
            style={[styles.ctaButton, (!hasResponse || isSaving) && styles.ctaButtonDisabled]}
            disabled={!hasResponse || isSaving}
            onPress={handleNext}
            activeOpacity={0.85}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Text style={styles.ctaButtonText}>
                  {isLast ? 'Finish Questionnaire' : 'Next Question'}
                </Text>
                <Ionicons
                  name={isLast ? 'checkmark-circle' : 'arrow-forward'}
                  size={20}
                  color="#FFFFFF"
                />
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // ── Nav (exact match to adhd.tsx) ──
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  // ── Progress ──
  progressTrack: { height: 4, backgroundColor: '#F0F0F0', marginHorizontal: 20, borderRadius: 2 },
  progressFill: { height: '100%', backgroundColor: GREEN, borderRadius: 2 },
  counterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
  counterLeft: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  domainDot: { width: 8, height: 8, borderRadius: 4 },
  counterSub: { fontSize: 13, fontWeight: '500', color: '#666' },
  counterText: { fontSize: 14, fontWeight: '700', color: GREEN },

  // ── Question card ──
  questionCard: {
    backgroundColor: '#F8FFFE',
    borderRadius: 18,
    padding: 22,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  // Soft grey lead-in — tells user what they're rating
  questionPrompt: {
    fontSize: 13,
    fontWeight: '500',
    color: '#888',
    lineHeight: 19,
    marginBottom: 10,
  },
  // The sentence completion — still readable weight, not overpowering
  questionSentence: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    lineHeight: 30,
  },

  // ── Scale hint ──
  scaleHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    paddingHorizontal: 4,
    gap: 8,
  },
  scaleHintText: { fontSize: 11, color: '#AAA', fontWeight: '500' },
  scaleHintLine: { flex: 1, height: 1, backgroundColor: '#EEE' },

  // ── Option cards (same base as adhd.tsx) ──
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#F0F0F0',
    backgroundColor: '#FAFAFA',
  },
  optionCardSelected: { borderColor: '#196450', backgroundColor: '#F0F9F6' },
  radioCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#CCCCCC', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  radioCircleSelected: { borderColor: '#196450' },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#196450' },
  optionText: { fontSize: 16, fontWeight: '600', color: '#333' },
  optionTextSelected: { color: '#196450' },

  attribution: { fontSize: 11, color: '#BBB', textAlign: 'center', marginTop: 20, lineHeight: 16, paddingHorizontal: 8 },

  // ── Footer ──
  footer: { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  footerHint: { fontSize: 13, color: '#AAA', textAlign: 'center', marginBottom: 10, fontWeight: '500' },
  cardShadow: { backgroundColor: '#FFFFFF', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  ctaButton: { backgroundColor: '#196450', borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonDisabled: { backgroundColor: '#A5C9C3' },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
