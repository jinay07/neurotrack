import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { StatusBar } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

import {
  SPELLING_METADATA,
  SPELLING_PRACTICE_ITEMS,
  SPELLING_SCORED_ITEMS,
  SpellingItem
} from '../../../constants/dyslexia/spelling';
import { useAppStore } from '../../../store/useAppStore';
import { saveDyslexiaTaskResult } from '../../../services/firebase/dyslexiaAssessment';
import { Colors } from '../../../constants/colors';

type ScreenState = 'intro' | 'practice' | 'practice_complete' | 'task' | 'completed';

interface RandomizedItem extends SpellingItem {
  randomizedOptions: string[];
}

function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

// Custom Audio Button to handle dynamic track loading gracefully
function AudioReplayButton({ source, autoPlay = true }: { source: any, autoPlay?: boolean }) {
  const player = useAudioPlayer(source);

  useEffect(() => {
    if (autoPlay && player) {
      player.play();
    }
  }, [autoPlay, player]);

  return (
    <TouchableOpacity 
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 24, marginBottom: 40, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}
      onPress={() => {
        if (player) {
          player.pause();
          setTimeout(() => {
            player.seekTo(0);
            player.play();
          }, 10);
        }
      }}
    >
      <Ionicons name="volume-medium" size={24} color={Colors.primary} />
      <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 16 }}>Replay Audio</Text>
    </TouchableOpacity>
  );
}

export default function SpellingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAppStore();

  const age = profile?.age ?? 0;
  const gradeStr = profile?.grade || null;
  const gradeMatch = gradeStr ? gradeStr.match(/\d+/) : null;
  const gradeNum = gradeMatch ? parseInt(gradeMatch[0], 10) : (gradeStr && /kindergarten|kg/i.test(gradeStr) ? 1 : null);
  const grade = gradeNum !== null && !isNaN(gradeNum) ? gradeNum : null;

  const [screen, setScreen] = useState<ScreenState>('intro');
  const [showResearch, setShowResearch] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // ── Randomization State (Created once per session) ──
  const [practiceItems, setPracticeItems] = useState<RandomizedItem[]>([]);
  const [scoredItems, setScoredItems] = useState<RandomizedItem[]>([]);

  useEffect(() => {
    // Shuffle practice items and their internal options
    const shuffledPractice = shuffleArray(SPELLING_PRACTICE_ITEMS).map(item => ({
      ...item,
      randomizedOptions: shuffleArray(item.options)
    }));
    setPracticeItems(shuffledPractice);

    // Shuffle scored items and their internal options
    const shuffledScored = shuffleArray(SPELLING_SCORED_ITEMS).map(item => ({
      ...item,
      randomizedOptions: shuffleArray(item.options)
    }));
    setScoredItems(shuffledScored);
  }, []);

  // ── Audio Player Setup ──
  // Intro Instruction
  const introAudio = useAudioPlayer(require('../../../assets/audio/dyslexia/spelling/spelling-instructions.mp3'));
  const introAudioStatus = useAudioPlayerStatus(introAudio);
  
  // Autoplay intro
  useEffect(() => {
    if (screen === 'intro') {
      introAudio.play();
    } else {
      introAudio.pause();
    }
  }, [screen]);

  // ── Practice State ──
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [practiceFeedback, setPracticeFeedback] = useState<'correct' | 'incorrect' | null>(null);

  const handlePracticeAnswer = (selectedSpelling: string) => {
    if (practiceFeedback) return; // Prevent double tap

    const currentItem = practiceItems[practiceIdx];
    if (selectedSpelling === currentItem.correctAnswer) {
      setPracticeFeedback('correct');
    } else {
      setPracticeFeedback('incorrect');
    }
  };

  const nextPractice = () => {
    setPracticeFeedback(null);
    if (practiceIdx < practiceItems.length - 1) {
      setPracticeIdx(i => i + 1);
    } else {
      setScreen('practice_complete');
    }
  };

  // ── Scored Task State ──
  const [itemIndex, setItemIndex] = useState(0);
  const [responses, setResponses] = useState<any[]>([]);
  const [taskSelectedOpt, setTaskSelectedOpt] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  const handleScoredAnswer = (opt: string) => {
    if (isLocked) return;
    setTaskSelectedOpt(opt);
  };

  const nextTaskItem = () => {
    if (!taskSelectedOpt) return;
    if (isLocked) return;
    setIsLocked(true);

    const currentItem = scoredItems[itemIndex];
    const isCorrect = taskSelectedOpt === currentItem.correctAnswer;

    const responseRecord = {
      itemId: currentItem.id,
      target: currentItem.target,
      selectedAnswer: taskSelectedOpt,
      correctAnswer: currentItem.correctAnswer,
      isCorrect,
      presentedOptions: currentItem.randomizedOptions,
      presentationIndex: itemIndex,
    };

    const newResponses = [...responses, responseRecord];
    setResponses(newResponses);

    if (itemIndex < scoredItems.length - 1) {
      setItemIndex(i => i + 1);
      setTaskSelectedOpt(null);
      setIsLocked(false);
    } else {
      finishTask(newResponses);
    }
  };

  const finishTask = async (finalResponses: any[]) => {
    setIsSaving(true);
    
    const totalItems = scoredItems.length;
    const correctCount = finalResponses.filter(r => r.isCorrect).length;

    if (finalResponses.length !== totalItems) {
      console.warn('Incomplete spelling assessment reached finishTask');
      setIsSaving(false);
      return;
    }

    const incorrectCount = totalItems - correctCount;
    const accuracyPercent = Number(((correctCount / totalItems) * 100).toFixed(2));

    const taskResult = {
      taskType: 'spelling',
      formId: SPELLING_METADATA.formId,
      formVersion: SPELLING_METADATA.formVersion,
      sourceMetadata: SPELLING_METADATA,
      ageAtAssessment: age,
      gradeAtAssessment: grade,
      scoringMethod: 'caregiver_observed',
      automaticSpeechScoring: false,
      totalItems,
      responses: finalResponses,
      presentedItemOrder: scoredItems.map(item => item.id),
      attemptedCount: finalResponses.length,
      correctCount,
      incorrectCount,
      rawScore: correctCount,
      accuracyPercent,
      assessmentLanguage: 'English',
      timestamp: new Date().toISOString(),
    };

    try {
      if (user?.uid) {
        await saveDyslexiaTaskResult(user.uid, null, 'spelling', taskResult);
      }
      setScreen('completed');
    } catch {
      Alert.alert('Error', 'Could not save results. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // ─────────────────────────────────────────────────
  // INTRO SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'intro') {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <ExpoStatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <View style={styles.navSpacer} />
            <Text style={styles.navTitle}>Spelling</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 72 }} showsVerticalScrollIndicator={true}>
          <Animated.View entering={FadeInDown.duration(300)}>
            <View style={{ marginTop: 12, marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>Spelling Words</Text>
              <Text style={styles.sectionSubtitle}>Choose the correct spelling</Text>
            </View>

            <View style={[styles.infoBanner, { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' }]}>
              <Ionicons name="volume-high-outline" size={24} color={Colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.infoBannerText, { color: '#374151' }]}>
                  You will hear words by themselves and in sentences.{'\n\n'}
                  You will see four different spellings of each word.{'\n\n'}
                  Your job is to click the spelling you think is correct.
                </Text>
              </View>
            </View>

            <TouchableOpacity 
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F8FAFC', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 24, alignSelf: 'flex-start', marginBottom: 24, borderWidth: 1, borderColor: '#CBD5E1', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 }}
              onPress={() => {
                introAudio.pause();
                setTimeout(() => {
                  introAudio.seekTo(0);
                  introAudio.play();
                }, 10);
              }}
            >
              <Ionicons name={introAudioStatus.playing ? "volume-high" : "play"} size={20} color={Colors.primary} />
              <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 15 }}>
                {introAudioStatus.playing ? "Playing..." : "Replay Instructions"}
              </Text>
            </TouchableOpacity>

            <View style={styles.plainNote}>
              <Ionicons name="hand-left-outline" size={20} color="#6B7280" />
              <Text style={styles.plainNoteText}>
                The adult can hand the device to the child, or tap the answer the child points to.
              </Text>
            </View>

            {/* Research Basis */}
            <TouchableOpacity style={[styles.researchToggle, { marginTop: 32 }]} onPress={() => setShowResearch(v => !v)} activeOpacity={0.7}>
              <Text style={styles.researchToggleText}>Research basis</Text>
              <Ionicons name={showResearch ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
            </TouchableOpacity>

            {showResearch && (
              <Animated.View entering={FadeInDown.duration(250)} style={styles.researchBox}>
                <Text style={styles.researchText}>
                  This screening activity is based on a validated academic research instrument designed to assess early literacy and spelling recognition.
                </Text>
                <View style={styles.researchDivider} />
                <View style={styles.researchRow}><Text style={styles.researchLabel}>Task</Text><Text style={styles.researchValue}>Spelling & Recognition</Text></View>
                <View style={styles.researchRow}><Text style={styles.researchLabel}>Toolkit</Text><Text style={styles.researchValue}>{SPELLING_METADATA.sourceTitle}</Text></View>
                <View style={styles.researchRow}><Text style={styles.researchLabel}>Source</Text><Text style={styles.researchValue}>{SPELLING_METADATA.sourceMaterial}</Text></View>
                <View style={styles.researchRow}><Text style={styles.researchLabel}>Year</Text><Text style={styles.researchValue}>{SPELLING_METADATA.sourceYear}</Text></View>
                <Text style={[styles.researchText, { marginTop: 10, fontSize: 12, color: '#9CA3AF' }]}>
                  NeuroTrack is not affiliated with the original authors. This task does not diagnose dyslexia.
                </Text>
              </Animated.View>
            )}

            <View style={[styles.ctaShadow, { marginTop: 32 }]}>
              <TouchableOpacity style={styles.ctaButton} activeOpacity={0.87} onPress={() => setScreen('practice')}>
                <Text style={styles.ctaButtonText}>Start Practice</Text>
                <Ionicons name="play" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // PRACTICE SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'practice') {
    const currentItem = practiceItems[practiceIdx];
    
    return (
      <LinearGradient colors={['#F4F7FB', '#E0E7FF']} style={{ flex: 1 }}>
        <ExpoStatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: 'transparent' }}>
          <View style={styles.navBar}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[styles.navTitle, { includeFontPadding: false, marginBottom: 2 }]}>Practice</Text>
              <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '800', includeFontPadding: false }}>
                {practiceIdx + 1} of {practiceItems.length}
              </Text>
            </View>
          </View>
        </View>

        <Animated.View key={practiceIdx} entering={FadeIn.duration(280)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
          
          {practiceFeedback === 'correct' && (
            <Animated.Text entering={FadeInDown.duration(200)} style={[styles.practicePrompt, { color: '#22C55E', marginBottom: 32 }]}>Great job!</Animated.Text>
          )}
          {practiceFeedback === 'incorrect' && (
            <Animated.Text entering={FadeInDown.duration(200)} style={[styles.practicePrompt, { color: '#E11D48', marginBottom: 32 }]}>Not quite!{'\n'}Make sure you read the spellings carefully before choosing.</Animated.Text>
          )}
          {!practiceFeedback && (
            <Text style={[styles.practicePrompt, { marginBottom: 32 }]}>Choose the correct spelling</Text>
          )}

          <AudioReplayButton key={currentItem.id} source={currentItem.audioRef} autoPlay={true} />

          {/* Spelling Options Grid */}
          <View style={styles.optionsGrid}>
            {currentItem.randomizedOptions.map((opt, idx) => {
              const isSelected = practiceFeedback !== null;
              const isCorrectOpt = opt === currentItem.correctAnswer;
              let bgColor = '#FFFFFF';
              let borderColor = '#E5E7EB';
              let textColor = '#1F2937';

              if (practiceFeedback) {
                if (isCorrectOpt) {
                  bgColor = '#F0FDF4';
                  borderColor = '#4ADE80';
                  textColor = '#166534';
                }
              }

              return (
                <TouchableOpacity 
                  key={idx}
                  style={[styles.optionCard, { backgroundColor: bgColor, borderColor: borderColor }]}
                  activeOpacity={0.7}
                  disabled={practiceFeedback !== null}
                  onPress={() => handlePracticeAnswer(opt)}
                >
                  <Text style={[styles.optionText, { color: textColor }]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {practiceFeedback && (
            <Animated.View entering={FadeInDown.duration(280)} style={[styles.ctaShadow, { width: '100%', marginTop: 32 }]}>
              <TouchableOpacity
                style={[styles.ctaButton, { backgroundColor: Colors.primary }]}
                activeOpacity={0.87}
                onPress={nextPractice}
              >
                <Text style={styles.ctaButtonText}>Next</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFF" />
              </TouchableOpacity>
            </Animated.View>
          )}
        </Animated.View>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────
  // PRACTICE COMPLETE SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'practice_complete') {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <ExpoStatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <View style={styles.navSpacer} />
            <Text style={styles.navTitle}>Practice Complete</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <Animated.View entering={FadeInDown.duration(300)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 }}>
          <Ionicons name="star" size={52} color="#FBBF24" style={{ marginBottom: 16 }} />
          <Text style={styles.sectionTitle}>Practice complete</Text>
          <Text style={[styles.sectionSubtitle, { textAlign: 'center', marginBottom: 32, fontSize: 16 }]}>
            You're ready for the assessment!
          </Text>

          <View style={[styles.ctaShadow, { width: '100%' }]}>
            <TouchableOpacity style={styles.ctaButton} activeOpacity={0.87} onPress={() => setScreen('task')}>
              <Text style={styles.ctaButtonText}>Start Assessment</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFF" />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // TASK SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'task') {
    const currentItem = scoredItems[itemIndex];
    
    return (
      <LinearGradient colors={['#F4F7FB', '#E0E7FF']} style={{ flex: 1 }}>
        <ExpoStatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: 'transparent' }}>
          <View style={styles.navBar}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[styles.navTitle, { includeFontPadding: false, marginBottom: 2 }]}>Spelling</Text>
              <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '800', includeFontPadding: false }}>
                {itemIndex + 1} of {scoredItems.length}
              </Text>
            </View>
          </View>
        </View>

        <Animated.View key={itemIndex} entering={FadeIn.duration(280)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
          
          <Text style={[styles.practicePrompt, { marginBottom: 32 }]}>Choose the correct spelling</Text>

          <AudioReplayButton key={currentItem.id} source={currentItem.audioRef} autoPlay={true} />

          {/* Spelling Options Grid */}
          <View style={styles.optionsGrid}>
            {currentItem.randomizedOptions.map((opt, idx) => {
              const isSelected = taskSelectedOpt === opt;
              let bgColor = '#FFFFFF';
              let borderColor = '#D1D5DB';
              let textColor = '#374151';

              if (isSelected) {
                bgColor = '#EEF2FF';
                borderColor = Colors.primary;
                textColor = Colors.primary;
              }

              return (
                <TouchableOpacity 
                  key={idx}
                  style={[styles.optionCard, { backgroundColor: bgColor, borderColor: borderColor }, isLocked && { opacity: 0.8 }]}
                  activeOpacity={0.7}
                  disabled={isLocked}
                  onPress={() => handleScoredAnswer(opt)}
                >
                  <Text style={[styles.optionText, { color: textColor }]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          
          {taskSelectedOpt && !isSaving && (
            <Animated.View entering={FadeInDown.duration(280)} style={[styles.ctaShadow, { width: '100%', marginTop: 32 }]}>
              <TouchableOpacity
                style={[styles.ctaButton, { backgroundColor: Colors.primary }]}
                activeOpacity={0.87}
                onPress={nextTaskItem}
              >
                <Text style={styles.ctaButtonText}>{itemIndex === scoredItems.length - 1 ? 'Finish' : 'Next'}</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFF" />
              </TouchableOpacity>
            </Animated.View>
          )}

          {isSaving && (
            <View style={{ position: 'absolute', bottom: 40 }}>
              <Text style={{ fontWeight: '600', color: '#6B7280' }}>Saving results...</Text>
            </View>
          )}

        </Animated.View>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────
  // COMPLETED SCREEN — ASD-style green fullscreen
  // ─────────────────────────────────────────────────
  if (screen === 'completed') {
    return (
      <View style={{ flex: 1, backgroundColor: '#196450', alignItems: 'center', justifyContent: 'center' }}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        <Animated.View entering={FadeInDown.duration(600).springify()} style={{ width: '100%', alignItems: 'center', paddingHorizontal: 32 }}>
          <View style={{
            width: 100, height: 100, borderRadius: 50,
            backgroundColor: 'rgba(255,255,255,0.15)',
            alignItems: 'center', justifyContent: 'center', marginBottom: 24,
          }}>
            <Ionicons name="checkmark-done" size={64} color="#FFFFFF" />
          </View>
          <Text style={{ fontSize: 26, fontWeight: '800', color: '#FFFFFF', textAlign: 'center', marginBottom: 12 }}>
            Screening Completed
          </Text>
          <Text style={{ fontSize: 15, color: 'rgba(255,255,255,0.8)', textAlign: 'center', lineHeight: 22, marginBottom: 32 }}>
            Your responses have been successfully saved. Generating your report...
          </Text>
          <TouchableOpacity
            onPress={() => router.replace('/tests/dyslexia/results' as any)}
            activeOpacity={0.85}
            style={{
              backgroundColor: '#FFFFFF', borderRadius: 18, height: 58,
              paddingHorizontal: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
              width: '100%',
            }}
          >
            <Text style={{ color: '#196450', fontSize: 17, fontWeight: '700' }}>Done</Text>
            <Ionicons name="arrow-forward" size={20} color="#196450" />
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  }


  return null;
}

// ─────────────────────────────────────────────────────
// Shared styles
// ─────────────────────────────────────────────────────
const styles = StyleSheet.create({
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  sectionTitle: { fontSize: 24, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5, marginBottom: 6, textAlign: 'center' },
  sectionSubtitle: { fontSize: 14, color: '#666', fontWeight: '500', textAlign: 'center' },

  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9', borderRadius: 14, padding: 16, marginBottom: 16, gap: 12 },
  infoBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: '#196450', lineHeight: 20 },

  plainNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12, paddingHorizontal: 8 },
  plainNoteText: { flex: 1, fontSize: 14, color: '#4B5563', lineHeight: 20 },

  researchToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12 },
  researchToggleText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  researchBox: { backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16, marginTop: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  researchText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  researchDivider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 12 },
  researchRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  researchLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', width: 70 },
  researchValue: { fontSize: 12, color: '#374151', flex: 1, flexWrap: 'wrap' },

  ctaShadow: { backgroundColor: '#FFFFFF', borderRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  ctaButton: { backgroundColor: Colors.primary, borderRadius: 24, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  successIconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },

  exampleContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 12, marginBottom: 24 },

  practicePrompt: { fontSize: 20, fontWeight: '700', color: '#1A1A1A', textAlign: 'center' },

  optionsGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'space-between'
  },
  optionCard: {
    width: '47%',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 20,
    paddingVertical: 24,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2
  },
  optionText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1F2937'
  }
});
