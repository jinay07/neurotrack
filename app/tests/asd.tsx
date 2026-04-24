import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { ASD_QUESTIONS } from '../../constants/questions';
import { analyzeASD } from '../../services/scoring/asd';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export default function ASDScreen() {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>(Array(ASD_QUESTIONS.length).fill(-1));
  const [isProcessing, setIsProcessing] = useState(false);

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, setLatestResult } = useAppStore();

  const currentQuestion = ASD_QUESTIONS[currentQuestionIndex];
  const progress = (currentQuestionIndex / ASD_QUESTIONS.length) * 100;
  const isLast = currentQuestionIndex === ASD_QUESTIONS.length - 1;

  const handleSelectOption = (weight: number) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = weight;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (answers[currentQuestionIndex] === -1) {
      Alert.alert('Required', 'Please select an option to continue.');
      return;
    }
    setCurrentQuestionIndex(curr => curr + 1);
  };

  const handleBack = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(curr => curr - 1);
    } else {
      router.back();
    }
  };

  const handleSubmit = async () => {
    if (answers.includes(-1)) {
      Alert.alert('Incomplete', 'Please answer all questions before submitting.');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'You must be logged in to generate results. Please log in and try again.');
      return;
    }

    setIsProcessing(true);

    try {
      const result = analyzeASD(answers);
      if (!result || !result.disorder) {
        throw new Error('Failed to compute ASD result. Please try again.');
      }
      setLatestResult(result);
      router.replace({ pathname: '/results/[disorder]', params: { disorder: 'asd' } } as any);
    } catch (error: any) {
      Alert.alert('Analysis Error', error?.message ?? 'Something went wrong. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Nav header */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <TouchableOpacity
            onPress={handleBack}
            style={styles.navBackBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={26} color="#111" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>ASD Screening</Text>
          <View style={styles.navSpacer} />
        </View>
      </View>

      {/* Progress bar + counter */}
      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${progress}%`, backgroundColor: Colors.asd },
            ]}
          />
        </View>
        <Text style={styles.progressCounter}>
          {currentQuestionIndex + 1}/{ASD_QUESTIONS.length}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      >
        {/* Section heading */}
        <View style={{ marginTop: 16, marginBottom: 20 }}>
          <Text style={styles.sectionTitle}>Social & Behaviour Survey</Text>
          <Text style={styles.sectionSubtitle}>Answer each question as accurately as possible</Text>
        </View>

        {/* Info banner */}
        <View style={styles.infoBanner}>
          <MaterialCommunityIcons name="information-outline" size={18} color="#196450" />
          <Text style={styles.infoBannerText}>
            Select the option that best describes the child's typical behaviour.
          </Text>
        </View>

        {/* Question card */}
        <View style={{ marginBottom: 20 }}>
          <View style={styles.cardShadow}>
            <View style={styles.cardInner}>

              {/* Card header */}
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderIcon}>
                  <Text style={{ fontSize: 22 }}>🧩</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.cardHeaderTitle}>Question {currentQuestionIndex + 1}</Text>
                  <Text style={styles.cardHeaderSub}>of {ASD_QUESTIONS.length} questions</Text>
                </View>
                <View style={styles.partBadge}>
                  <Text style={styles.partBadgeText}>{Math.round(progress)}%</Text>
                </View>
              </View>

              {/* Question text */}
              <View style={styles.questionContainer}>
                <Text style={styles.questionText}>{currentQuestion.question}</Text>
              </View>

              {/* Options */}
              <View style={styles.optionsList}>
                {currentQuestion.options.map((option, index) => {
                  const isSelected = answers[currentQuestionIndex] === option.weight;
                  return (
                    <TouchableOpacity
                      key={index}
                      activeOpacity={0.75}
                      onPress={() => handleSelectOption(option.weight)}
                      style={[
                        styles.optionRow,
                        isSelected
                          ? { borderColor: Colors.asd, backgroundColor: `${Colors.asd}10` }
                          : { borderColor: '#EFEFEF', backgroundColor: '#FAFAFA' },
                        index < currentQuestion.options.length - 1 && { marginBottom: 10 },
                      ]}
                    >
                      <View
                        style={[
                          styles.optionRadio,
                          { borderColor: isSelected ? Colors.asd : '#D1D5DB' },
                        ]}
                      >
                        {isSelected && (
                          <View
                            style={[styles.optionRadioInner, { backgroundColor: Colors.asd }]}
                          />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.optionLabel,
                          isSelected && { color: '#1A1A1A' },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

            </View>
          </View>
        </View>

        {/* Tip banner */}
        <View style={styles.tipBanner}>
          <MaterialCommunityIcons name="lightbulb-outline" size={16} color="#196450" />
          <Text style={styles.tipText}>
            Tap an option — the survey advances automatically to the next question.
          </Text>
        </View>

        {/* CTA */}
        {isLast ? (
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={answers[currentQuestionIndex] === -1 || isProcessing}
            activeOpacity={0.85}
            style={[
              styles.ctaButton,
              (answers[currentQuestionIndex] === -1 || isProcessing) && styles.ctaButtonDisabled,
            ]}
          >
            {isProcessing ? (
              <MaterialCommunityIcons name="loading" size={20} color="#FFFFFF" />
            ) : (
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
            )}
            <Text style={styles.ctaButtonText}>
              {isProcessing ? 'Analysing…' : 'Complete Survey'}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleNext}
            disabled={answers[currentQuestionIndex] === -1}
            activeOpacity={0.85}
            style={[
              styles.ctaButton,
              answers[currentQuestionIndex] === -1 && styles.ctaButtonDisabled,
            ]}
          >
            <Text style={styles.ctaButtonText}>Next Question</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={handleBack} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Go Back</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // ── Nav bar ───────────────────────────────────────────────────
  navBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E8E8E8',
  },
  navBackBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: '#111',
    letterSpacing: -0.3,
  },
  navSpacer: {
    width: 40,
  },

  // ── Progress ──────────────────────────────────────────────────
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F0F0F0',
  },
  progressTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EFEFEF',
    overflow: 'hidden',
  },
  progressFill: {
    height: 8,
    borderRadius: 4,
  },
  progressCounter: {
    fontSize: 12,
    fontWeight: '700',
    color: '#999',
    minWidth: 36,
    textAlign: 'right',
  },

  // ── Section heading ───────────────────────────────────────────
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#888',
    fontWeight: '500',
  },

  // ── Info banner ───────────────────────────────────────────────
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9F6',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 8,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: '#196450',
    lineHeight: 18,
  },

  // ── Card ──────────────────────────────────────────────────────
  cardShadow: {
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
    backgroundColor: '#FFFFFF',
  },
  cardInner: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F3F3',
  },
  cardHeaderIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F3EFFF',
    borderWidth: 2,
    borderColor: '#DDD6FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    letterSpacing: -0.2,
  },
  cardHeaderSub: {
    fontSize: 12,
    color: '#888',
    fontWeight: '500',
    marginTop: 3,
  },
  partBadge: {
    backgroundColor: '#F3EFFF',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  partBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6D28D9',
  },

  // ── Question ──────────────────────────────────────────────────
  questionContainer: {
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F3F3',
  },
  questionText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A1A1A',
    lineHeight: 26,
    letterSpacing: -0.2,
  },

  // ── Options ───────────────────────────────────────────────────
  optionsList: {
    padding: 16,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  optionRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  optionRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  optionLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#555',
    lineHeight: 22,
  },

  // ── Tip banner ────────────────────────────────────────────────
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9F6',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 8,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#196450',
    lineHeight: 18,
  },

  // ── CTA button ────────────────────────────────────────────────
  ctaButton: {
    backgroundColor: '#196450',
    borderRadius: 20,
    width: '100%',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  ctaButtonDisabled: {
    opacity: 0.5,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  // ── Cancel ────────────────────────────────────────────────────
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 18,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#888',
  },
});