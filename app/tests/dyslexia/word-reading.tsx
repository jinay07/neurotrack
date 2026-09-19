import React, { useState, useRef } from 'react';
import { Platform, 
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
 } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';

import {
  ASER_WORD_READING_ITEMS,
  ASER_WORD_READING_CONFIG,
  ASER_WORD_READING_METADATA,
  type AserWordItem,
} from '../../../constants/dyslexia/aser';
import { useAppStore } from '../../../store/useAppStore';
import { saveDyslexiaTaskResult } from '../../../services/firebase/dyslexiaAssessment';
import { Colors } from '../../../constants/colors';

// ─────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────
type ScreenState = 'intro' | 'task' | 'completed';
type WordResult = 'correct' | 'incorrect';
type WordState = 'unselected' | 'active' | 'completed';

interface WordResponse {
  itemId: string;
  word: string;
  result: WordResult;
  selectionOrder: number;   // 1–5: the order the assessor selected it
  sourcePosition: number;   // 1–10: position in the official ASER list
}

// ─────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────
export default function WordReadingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAppStore();

  // ── Age guard (6–13 only) ───────────────────────
  const age = profile?.age ?? 0;

  // ── Screen state ────────────────────────────────
  const [screen, setScreen] = useState<ScreenState>('intro');
  const [showResearch, setShowResearch] = useState(false);

  // ── Task state ──────────────────────────────────
  // activeWordId: which word is currently highlighted for the child to read
  const [activeWordId, setActiveWordId] = useState<string | null>(null);
  // completedIds: set of itemIds that have been responded to
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  // responses: ordered list of recorded word responses
  const [responses, setResponses] = useState<WordResponse[]>([]);
  const responsesRef = useRef<WordResponse[]>([]);
  const scrollRef = useRef<any>(null);

  const [isSaving, setIsSaving] = useState(false);

  // ── Derived counts ──────────────────────────────
  const attemptedCount = responses.length;
  const { wordsToAdminister, wordLevelThreshold } = ASER_WORD_READING_CONFIG;

  // ── Age protection ──────────────────────────────
  // Redirect if outside 6–13 range — done lazily on entering task
  const handleStartTask = () => {
    if (age < 6 || age > 13) {
      Alert.alert(
        'Not Available',
        'This activity is designed for children aged 6 to 13.',
        [{ text: 'Go Back', onPress: () => router.back() }],
      );
      return;
    }
    setScreen('task');
  };

  // ── Word tap ────────────────────────────────────
  const handleWordTap = (item: AserWordItem) => {
    // Cannot tap completed words
    if (completedIds.has(item.id)) return;
    // Toggle: tap active word again → deselect
    setActiveWordId(prev => (prev === item.id ? null : item.id));
  };

  // ── Record response ─────────────────────────────
  const handleResponse = (result: WordResult) => {
    if (!activeWordId) return;

    const item = ASER_WORD_READING_ITEMS.find(w => w.id === activeWordId);
    if (!item) return;

    const selectionOrder = responsesRef.current.length + 1;
    const record: WordResponse = {
      itemId: item.id,
      word: item.word,
      result,
      selectionOrder,
      sourcePosition: item.sourcePosition,
    };

    const newResponses = [...responsesRef.current, record];
    responsesRef.current = newResponses;
    setResponses(newResponses);

    const newCompleted = new Set(completedIds);
    newCompleted.add(activeWordId);
    setCompletedIds(newCompleted);
    setActiveWordId(null);

    // Check completion
    if (newResponses.length >= wordsToAdminister) {
      finishTask(newResponses);
    }
  };

  // ── Undo ────────────────────────────────────────
  const handleUndo = () => {
    const prev = [...responsesRef.current];
    if (prev.length === 0) return;

    const last = prev.pop()!;
    responsesRef.current = prev;
    setResponses(prev);

    const newCompleted = new Set(completedIds);
    newCompleted.delete(last.itemId);
    setCompletedIds(newCompleted);
    setActiveWordId(null);
  };

  // ── Finish ──────────────────────────────────────
  const finishTask = async (finalResponses: WordResponse[]) => {
    setIsSaving(true);

    const correctCount = finalResponses.filter(r => r.result === 'correct').length;
    const incorrectCount = finalResponses.filter(r => r.result === 'incorrect').length;
    const wordReadingCriterionMet = correctCount >= wordLevelThreshold;

    const taskResult = {
      taskVersion: ASER_WORD_READING_METADATA.taskVersion,
      sourceMetadata: {
        instrument: ASER_WORD_READING_METADATA.instrument,
        instrumentFullName: ASER_WORD_READING_METADATA.instrumentFullName,
        organization: ASER_WORD_READING_METADATA.organization,
        task: ASER_WORD_READING_METADATA.task,
        sourceDocument: ASER_WORD_READING_METADATA.sourceDocument,
        formYear: ASER_WORD_READING_METADATA.formYear,
        assessmentLanguage: ASER_WORD_READING_METADATA.assessmentLanguage,
      },
      // Raw per-word responses — ONLY administered words stored
      responses: finalResponses,
      // Aggregate
      attemptedCount: finalResponses.length,
      correctCount,
      incorrectCount,
      wordReadingCriterionMet,
      // Unselected words are NOT stored. They do not affect score.
      ageAtAdministration: age,
      startedAt: null, // tracked by Firestore serverTimestamp on creation
    };

    try {
      if (user?.uid) {
        await saveDyslexiaTaskResult(user.uid, null, 'aser_word_reading', taskResult);
      }
      setScreen('completed');
    } catch {
      Alert.alert('Error', 'Could not save results. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // ─────────────────────────────────────────────────
  // INTRO SCREEN — mirrors Letter-Sound Skills intro
  // ─────────────────────────────────────────────────
  if (screen === 'intro') {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar style="dark" />

        {/* Nav */}
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.navBackBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
            </TouchableOpacity>
            <Text style={styles.navTitle}>Basic Word Reading</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 72 }}
          showsVerticalScrollIndicator={true}
          style={{ flex: 1 }}
        >
          <Animated.View entering={FadeInDown.duration(300)}>
            {/* Title */}
            <View style={{ marginTop: 12, marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>Basic Word Reading</Text>
              <Text style={styles.sectionSubtitle}>Ages 6 – 13 · Read a few common English words</Text>
            </View>

            {/* Instruction banner */}
            <View style={styles.infoBanner}>
              <MaterialCommunityIcons name="book-open-variant" size={22} color={Colors.primary} />
              <Text style={styles.infoBannerText}>
                You'll see a set of familiar English words. Your child will read five of them aloud while an adult records each response.
              </Text>
            </View>

            {/* Example */}
            <View style={styles.exampleContainer}>
              <Text style={styles.exampleWord}>cat</Text>
              <Ionicons name="arrow-forward" size={28} color="#9CA3AF" style={{ marginTop: 4 }} />
              <Text style={styles.examplePhonetic}>child reads it aloud</Text>
            </View>

            {/* How it works note */}
            <View style={styles.plainNote}>
              <Ionicons name="hand-left-outline" size={20} color="#6B7280" />
              <Text style={styles.plainNoteText}>
                The assessor selects any 5 words from the list, one at a time, and records whether the child read each word correctly.
              </Text>
            </View>

            {/* Assessor note */}
            <View style={[styles.plainNote, { marginBottom: 32 }]}>
              <Ionicons name="person-outline" size={20} color="#6B7280" />
              <Text style={styles.plainNoteText}>
                An adult should record each response using the controls on screen. No timer is used.
              </Text>
            </View>

            {/* Research basis — matches letter-sound toggle */}
            <TouchableOpacity
              style={styles.researchToggle}
              onPress={() => {
                setShowResearch(v => {
                  const next = !v;
                  if (next) {
                    setTimeout(() => {
                      scrollRef.current?.scrollToEnd({ animated: true });
                    }, 150);
                  }
                  return next;
                });
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.researchToggleText}>Research basis</Text>
              <Ionicons
                name={showResearch ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={Colors.primary}
              />
            </TouchableOpacity>

            {showResearch && (
              <Animated.View entering={FadeInDown.duration(250)} style={styles.researchBox}>
                <Text style={styles.researchText}>
                  Based on the{' '}
                  <Text style={{ fontWeight: '700' }}>
                    Annual Status of Education Report (ASER)
                  </Text>
                  , developed by{' '}
                  <Text style={{ fontWeight: '700' }}>ASER Centre / Pratham</Text>.
                </Text>
                <View style={styles.researchDivider} />
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Assessment</Text>
                  <Text style={styles.researchValue}>Annual Status of Education Report (ASER)</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Organisation</Text>
                  <Text style={styles.researchValue}>ASER Centre / Pratham</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Task</Text>
                  <Text style={styles.researchValue}>English Word Reading</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Administration</Text>
                  <Text style={styles.researchValue}>Untimed word-reading task</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Source</Text>
                  <Text style={styles.researchValue}>Official ASER English assessment tool (2018)</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Age applicability</Text>
                  <Text style={styles.researchValue}>Ages 6–13 in NeuroTrack</Text>
                </View>
                <Text style={[styles.researchText, { marginTop: 10, fontSize: 12, color: '#9CA3AF' }]}>
                  NeuroTrack is not endorsed by or affiliated with ASER Centre or Pratham. This activity does not diagnose dyslexia.
                </Text>
              </Animated.View>
            )}

            {/* CTA */}
            <View style={[styles.ctaShadow, { marginTop: 32 }]}>
              <TouchableOpacity
                style={styles.ctaButton}
                activeOpacity={0.87}
                onPress={handleStartTask}
              >
                <Text style={styles.ctaButtonText}>Start Activity</Text>
                <Ionicons name="play" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // TASK SCREEN — word grid + assessor controls
  // ─────────────────────────────────────────────────
  if (screen === 'task') {
    const hasActiveWord = activeWordId !== null;
    const correctCount = responses.filter(r => r.result === 'correct').length;
    // Calculate cell height to fill space between instruction note and control buttons
    // on every phone size (iPhone 15, Samsung, OnePlus, Xiaomi, etc.)
    const { height: screenH } = Dimensions.get('window');
    const wordCellH = Math.max(Math.floor((screenH - insets.top - insets.bottom - 310) / 5), 50);

    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFF' }}>
        <StatusBar style="dark" />

        {/* Nav */}
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <View style={styles.navSpacer} />
            <Text style={styles.navTitle}>Basic Word Reading</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        {/* Progress indicator */}
        <View style={taskStyles.progressRow}>
          <Text style={taskStyles.progressText}>
            Words administered: <Text style={{ fontWeight: '900', color: Colors.primary }}>{attemptedCount}</Text> of {wordsToAdminister}
          </Text>
        </View>

        {/* Word Grid */}
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16 }}>
          <Animated.View entering={FadeInDown.duration(300)} style={taskStyles.instructionNote}>
            <Ionicons name="hand-left-outline" size={16} color="#6B7280" />
            <Text style={taskStyles.instructionNoteText}>
              Tap a word to select it, then record the child's response below.
            </Text>
          </Animated.View>

          <View style={taskStyles.wordGrid}>
            {ASER_WORD_READING_ITEMS.map(item => {
              const isCompleted = completedIds.has(item.id);
              const isActive = activeWordId === item.id;

              let wordState: WordState = 'unselected';
              if (isCompleted) wordState = 'completed';
              else if (isActive) wordState = 'active';

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    taskStyles.wordCell,
                    { height: wordCellH },
                    wordState === 'active' && taskStyles.wordCellActive,
                    wordState === 'completed' && taskStyles.wordCellCompleted,
                  ]}
                  onPress={() => handleWordTap(item)}
                  disabled={isCompleted}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      taskStyles.wordText,
                      wordState === 'active' && taskStyles.wordTextActive,
                      wordState === 'completed' && taskStyles.wordTextCompleted,
                    ]}
                    numberOfLines={1}
                  >
                    {item.word}
                  </Text>
                  {isCompleted && (
                    <View style={taskStyles.completedDot} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Assessor Controls */}
        <View style={[
          taskStyles.controlRow,
          { paddingBottom: insets.bottom + 8, paddingLeft: Math.max(insets.left, 8), paddingRight: Math.max(insets.right, 8) },
        ]}>
          {/* Undo */}
          <TouchableOpacity
            style={[taskStyles.ctrlBtn, { opacity: responses.length === 0 ? 0.35 : 1 }]}
            onPress={handleUndo}
            disabled={responses.length === 0}
          >
            <Ionicons name="arrow-undo" size={16} color="#374151" />
            <Text style={taskStyles.ctrlBtnText} numberOfLines={1}>Undo</Text>
          </TouchableOpacity>

          {/* Incorrect */}
          <TouchableOpacity
            style={[taskStyles.ctrlBtn, { backgroundColor: hasActiveWord ? '#E11D48' : '#F1F5F9', borderColor: hasActiveWord ? '#E11D48' : '#E2E8F0', opacity: hasActiveWord ? 1 : 0.45 }]}
            onPress={() => handleResponse('incorrect')}
            disabled={!hasActiveWord}
          >
            <Ionicons name="close" size={16} color={hasActiveWord ? '#FFFFFF' : '#94A3B8'} />
            <Text style={[taskStyles.ctrlBtnText, { color: hasActiveWord ? '#FFFFFF' : '#94A3B8' }]} numberOfLines={1}>Incorrect</Text>
          </TouchableOpacity>

          {/* Correct */}
          <TouchableOpacity
            style={[taskStyles.ctrlBtn, { backgroundColor: hasActiveWord ? '#22C55E' : '#F1F5F9', borderColor: hasActiveWord ? '#22C55E' : '#E2E8F0', opacity: hasActiveWord ? 1 : 0.45 }]}
            onPress={() => handleResponse('correct')}
            disabled={!hasActiveWord}
          >
            <Ionicons name="checkmark" size={16} color={hasActiveWord ? '#FFFFFF' : '#94A3B8'} />
            <Text style={[taskStyles.ctrlBtnText, { color: hasActiveWord ? '#FFFFFF' : '#94A3B8' }]} numberOfLines={1}>Correct</Text>
          </TouchableOpacity>
        </View>

        {isSaving && (
          <View style={taskStyles.savingOverlay}>
            <Text style={taskStyles.savingText}>Saving…</Text>
          </View>
        )}
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // COMPLETED SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'completed') {
    const correctCount = responses.filter(r => r.result === 'correct').length;
    const wordReadingCriterionMet = correctCount >= wordLevelThreshold;

    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <View style={styles.navSpacer} />
            <Text style={styles.navTitle}>All Done</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 72, flexGrow: 1, alignItems: 'center' }}
          showsVerticalScrollIndicator={true}
        >
          <Animated.View entering={FadeInDown.duration(300)} style={{ width: '100%', alignItems: 'center' }}>
            {/* Icon */}
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark-sharp" size={52} color={Colors.primary} />
            </View>

            <Text style={styles.sectionTitle}>Basic Word Reading Complete</Text>
            <Text style={[styles.sectionSubtitle, { textAlign: 'center', marginBottom: 28 }]}>
              Nice work completing this activity.
            </Text>

            {/* Results card */}
            <View style={completedStyles.resultCard}>
              <View style={completedStyles.resultRow}>
                <Text style={completedStyles.resultLabel}>Words read correctly</Text>
                <Text style={completedStyles.resultValue}>{correctCount} of {wordsToAdminister}</Text>
              </View>
              <View style={completedStyles.divider} />
              <View style={completedStyles.resultRow}>
                <Text style={completedStyles.resultLabel}>ASER Word-Reading Criterion</Text>
                <View style={[completedStyles.badge, wordReadingCriterionMet ? completedStyles.badgeAchieved : completedStyles.badgeNotAchieved]}>
                  <Text style={[completedStyles.badgeText, { color: wordReadingCriterionMet ? '#15803D' : '#9F1239' }]}>
                    {wordReadingCriterionMet ? 'Met' : 'Not met'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Disclaimer note */}
            <View style={completedStyles.disclaimerRow}>
              <Ionicons name="information-circle-outline" size={16} color="#9CA3AF" />
              <Text style={completedStyles.disclaimerText}>
                This reflects this ASER word-reading activity only and is not a diagnosis.
              </Text>
            </View>

            {/* Research basis toggle */}
            <TouchableOpacity
              style={[styles.researchToggle, { width: '100%', marginTop: 24 }]}
              onPress={() => setShowResearch(v => !v)}
              activeOpacity={0.7}
            >
              <Text style={styles.researchToggleText}>Research basis</Text>
              <Ionicons
                name={showResearch ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={Colors.primary}
              />
            </TouchableOpacity>

            {showResearch && (
              <Animated.View entering={FadeInDown.duration(250)} style={[styles.researchBox, { width: '100%' }]}>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Assessment</Text>
                  <Text style={styles.researchValue}>ASER English Word Reading</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Organisation</Text>
                  <Text style={styles.researchValue}>ASER Centre / Pratham</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Form</Text>
                  <Text style={styles.researchValue}>ASER 2018 English Testing Tool</Text>
                </View>
                <Text style={[styles.researchText, { marginTop: 10, fontSize: 12, color: '#9CA3AF' }]}>
                  NeuroTrack is not endorsed by or affiliated with ASER Centre or Pratham. This activity does not diagnose dyslexia.
                </Text>
              </Animated.View>
            )}

            {/* CTA */}
            <View style={[styles.ctaShadow, { marginTop: 32, width: '100%' }]}>
              <TouchableOpacity
                style={styles.ctaButton}
                activeOpacity={0.87}
                onPress={() => {
                  router.replace('/tests/dyslexia/nonword-decoding');
                }}
              >
                <Text style={styles.ctaButtonText}>
                  Next: Nonword Decoding
                </Text>
                <Ionicons name="arrow-forward" size={18} color="#FFF" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  return null;
}

// ─────────────────────────────────────────────────────
// Shared intro/completion styles (mirrors letter-sound.tsx)
// ─────────────────────────────────────────────────────
const styles = StyleSheet.create({
  navBar: {
    height: 44, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  sectionTitle: { fontSize: 24, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5, marginBottom: 6 },
  sectionSubtitle: { fontSize: 14, color: '#666', fontWeight: '500' },

  infoBanner: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9',
    borderRadius: 14, padding: 16, marginBottom: 16, gap: 12,
  },
  infoBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: '#196450', lineHeight: 20 },

  exampleContainer: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 16, paddingVertical: 12, marginBottom: 24,
  },
  exampleWord: { fontSize: 40, fontWeight: '900', color: '#111827' },
  examplePhonetic: { fontSize: 16, fontWeight: '600', color: '#6B7280', maxWidth: 140, textAlign: 'center' },

  plainNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12, paddingHorizontal: 8 },
  plainNoteText: { flex: 1, fontSize: 14, color: '#4B5563', lineHeight: 20 },

  researchToggle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 16,
    borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12,
  },
  researchToggleText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  researchBox: {
    backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16,
    marginTop: 8, borderWidth: 1, borderColor: '#E5E7EB',
  },
  researchText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  researchDivider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 12 },
  researchRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  researchLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', width: 90 },
  researchValue: { fontSize: 12, color: '#374151', flex: 1, flexWrap: 'wrap' },

  ctaShadow: {
    backgroundColor: '#FFFFFF', borderRadius: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18, shadowRadius: 20, elevation: 12,
  },
  ctaButton: {
    backgroundColor: Colors.primary, borderRadius: 20,
    width: '100%', paddingVertical: 18,
    alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 8,
  },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  successIconCircle: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: '#E8F5E9',
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
});

// ─────────────────────────────────────────────────────
// Task-screen styles
// ─────────────────────────────────────────────────────
const taskStyles = StyleSheet.create({
  progressRow: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  progressText: { fontSize: 14, fontWeight: '600', color: '#6B7280', textAlign: 'center' },

  instructionNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#F8F9FF', borderRadius: 10, padding: 12,
    marginBottom: 16, borderWidth: 1, borderColor: '#E0E7FF',
  },
  instructionNoteText: { flex: 1, fontSize: 13, color: '#4B5563', lineHeight: 18 },

  wordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 12,
    rowGap: 8,
    justifyContent: 'space-between',
  },
  wordCell: {
    width: '47%',
    paddingVertical: 0,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    position: 'relative',
  },
  wordCellActive: {
    borderColor: Colors.primary,
    backgroundColor: '#F0F9F6',
    shadowColor: Colors.primary,
    shadowOpacity: 0.18,
    elevation: 6,
  },
  wordCellCompleted: {
    borderColor: '#E2E8F0',
    backgroundColor: '#F9FAFB',
    opacity: 0.45,
  },
  wordText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: -0.5,
  },
  wordTextActive: { color: Colors.primary },
  wordTextCompleted: { color: '#94A3B8' },

  completedDot: {
    position: 'absolute',
    top: 8, right: 10,
    width: 8, height: 8,
    borderRadius: 4,
    backgroundColor: '#94A3B8',
  },

  // Control bar — exact same pattern as letter-sound taskStyles
  controlRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1, borderTopColor: 'rgba(226, 232, 240, 0.8)',
    paddingTop: 8, gap: 6,
    paddingHorizontal: 8,
  },
  ctrlBtn: {
    flex: 1,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, paddingVertical: 14,
    borderRadius: 24, borderWidth: 1.5, borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    minWidth: 0,
  },
  ctrlBtnText: { fontSize: 13, fontWeight: '700', color: '#374151', flexShrink: 1 },

  savingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center', justifyContent: 'center',
  },
  savingText: { fontSize: 16, fontWeight: '600', color: '#374151' },
});

// ─────────────────────────────────────────────────────
// Completed-screen styles
// ─────────────────────────────────────────────────────
const completedStyles = StyleSheet.create({
  resultCard: {
    width: '100%',
    backgroundColor: '#F9FAFB',
    borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB',
    padding: 20, marginBottom: 16,
  },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  resultLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#374151' },
  resultValue: { fontSize: 22, fontWeight: '900', color: '#111827' },
  divider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 16 },
  badge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  badgeAchieved: { backgroundColor: '#DCFCE7' },
  badgeNotAchieved: { backgroundColor: '#FFE4E6' },
  badgeText: { fontSize: 14, fontWeight: '700' },

  disclaimerRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    width: '100%', paddingHorizontal: 4,
  },
  disclaimerText: { flex: 1, fontSize: 12, color: '#9CA3AF', lineHeight: 18 },
});
