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
  updateAsdQuestionnaireProgress,
  completeAsdQuestionnaire,
} from '../../../services/firebase/assessment';
import { IASQ_ITEMS, IASQ_RESPONSE_OPTIONS } from '../../../constants/iasqData';

const TOTAL = 10;
const GREEN = '#196450';

function useOptionScaleAnims() {
  return useRef(IASQ_RESPONSE_OPTIONS.map(() => new Animated.Value(1))).current;
}

export default function IASQQuestionnaireScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const { assessmentId, informant } = useLocalSearchParams<{ assessmentId: string, informant: 'parent' | 'caregiver' }>();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<Record<number, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const optionAnims = useRef(IASQ_RESPONSE_OPTIONS.map(() => new Animated.Value(0))).current;
  const optionScales = useOptionScaleAnims();
  const progressAnim = useRef(new Animated.Value(0)).current;
  const cardScaleAnim = useRef(new Animated.Value(0.96)).current;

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

  useEffect(() => {
    if (!user || !assessmentId) return;
    (async () => {
      try {
        const iSnap = await getDoc(
          doc(db, 'users', user.uid, 'assessments', assessmentId, 'informants', informant)
        );
        if (iSnap.exists()) {
          const saved = iSnap.data().questionnaire?.responses ?? {};
          setResponses(saved);
          let first = 0;
          for (let i = 0; i < IASQ_ITEMS.length; i++) {
            if (saved[IASQ_ITEMS[i].id] === undefined) { first = i; break; }
            first = IASQ_ITEMS.length - 1;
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

  const currentItem = IASQ_ITEMS[currentIndex];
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
      updateAsdQuestionnaireProgress(user.uid, assessmentId, informant, responses).catch(console.error);
    }
    if (currentIndex < IASQ_ITEMS.length - 1) await navigateTo(currentIndex + 1);
    else await handleFinish();
  };

  const handleFinish = async () => {
    if (!user || !assessmentId || !informant) return;
    if (answeredCount < TOTAL) {
      Alert.alert('Incomplete', `Please answer all ${TOTAL} questions before finishing.`);
      return;
    }
    setIsSaving(true);
    try {
      let rawScore = 0;
      for (let i = 1; i <= TOTAL; i++) {
        rawScore += responses[i] ?? 0;
      }
      
      const scoring = {
        rawScore,
        maxScore: 10,
        cutoff: 1,
        screenPositive: rawScore >= 1,
      };

      await completeAsdQuestionnaire(user.uid, assessmentId, informant, responses, scoring);
      router.push({ pathname: '/tests/asd/functioning-intro', params: { assessmentId, informant } } as any);
      setIsSaving(false);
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

  const isLast = currentIndex === IASQ_ITEMS.length - 1;

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <TouchableOpacity
            onPress={handleBack}
            style={styles.navBackBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>IASQ Screening</Text>
          <View style={styles.navSpacer} />
        </View>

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

        <View style={styles.counterRow}>
          <View style={styles.counterLeft}>
            <View style={[styles.domainDot, { backgroundColor: GREEN }]} />
            <Text style={styles.counterSub}>Indian Autism Screening Questionnaire</Text>
          </View>
          <Text style={styles.counterText}>{currentIndex + 1} / {TOTAL}</Text>
        </View>
      </View>

      {/* Body */}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={true}
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateX: slideAnim }, { scale: cardScaleAnim }],
          }}
        >
          <View style={styles.questionCard}>
            <Text style={styles.questionSentence}>{currentItem.text}</Text>
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: fadeAnim }}>
          {IASQ_RESPONSE_OPTIONS.map((option, idx) => {
            const isSelected = responses[currentItem.id] === option.value;
            const scaleAnim = optionScales[idx];
            return (
              <Animated.View
                key={option.label}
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

        {/* Clinical Attribution */}
        <Text style={styles.attribution}>
          IASQ — Indian Autism Screening Questionnaire · Chakraborty et al., 2021 · CC0 Public Domain
        </Text>
      </ScrollView>

      {/* Footer */}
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
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  progressTrack: { height: 4, backgroundColor: '#F0F0F0', marginHorizontal: 20, borderRadius: 2 },
  progressFill: { height: '100%', backgroundColor: GREEN, borderRadius: 2 },
  counterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
  counterLeft: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  domainDot: { width: 8, height: 8, borderRadius: 4 },
  counterSub: { fontSize: 13, fontWeight: '500', color: '#666' },
  counterText: { fontSize: 14, fontWeight: '700', color: GREEN },

  questionCard: {
    backgroundColor: '#F8FFFE',
    borderRadius: 18,
    padding: 22,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  questionSentence: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    lineHeight: 30,
  },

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

  attribution: { fontSize: 11, color: '#BBB', textAlign: 'center', marginTop: 24, marginBottom: 40, lineHeight: 16, paddingHorizontal: 8 },

  footer: { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  footerHint: { fontSize: 13, color: '#AAA', textAlign: 'center', marginBottom: 10, fontWeight: '500' },
  cardShadow: { backgroundColor: '#FFFFFF', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  ctaButton: { backgroundColor: '#196450', borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonDisabled: { backgroundColor: '#A5C9C3' },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
