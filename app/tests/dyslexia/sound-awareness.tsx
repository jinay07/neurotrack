import React, { useState, useRef } from 'react';
import { Platform,  View, Text, StyleSheet, Alert, Dimensions, TouchableOpacity, ScrollView  } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';

import { INITIAL_SOUND_IDENTIFICATION } from '../../../constants/dyslexia/egra';
import { useAppStore } from '../../../store/useAppStore';
import { saveDyslexiaTaskResult } from '../../../services/firebase/dyslexiaAssessment';

import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ProgressBar } from '../../../components/ui/ProgressBar';
import { Colors } from '../../../constants/colors';

const { width } = Dimensions.get('window');

type TestState = 'instructions' | 'practice' | 'test' | 'completed';
type ResponseOption = 'correct' | 'incorrect' | 'no_response';

export default function SoundAwarenessScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();

  const [testState, setTestState] = useState<TestState>('instructions');
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [itemIndex, setItemIndex] = useState(0);
  const [responses, setResponses] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [showResearch, setShowResearch] = useState(false);
  const scrollRef = useRef<any>(null);

  const handleStartPractice = () => {
    setTestState('practice');
  };

  const handlePracticeResponse = () => {
    if (practiceIndex < INITIAL_SOUND_IDENTIFICATION.practice.length - 1) {
      setPracticeIndex((prev) => prev + 1);
    } else {
      setTestState('test');
    }
  };

  const handleTestResponse = async (responseType: ResponseOption) => {
    const currentItem = INITIAL_SOUND_IDENTIFICATION.items[itemIndex];
    const newResponses = [
      ...responses,
      {
        itemId: currentItem.id,
        word: currentItem.word,
        expectedInitialSound: currentItem.expectedSound,
        result: responseType,
      },
    ];
    
    setResponses(newResponses);

    // Check early stop rule at item 5 (index 4)
    if (itemIndex === 4) {
      const correctCountSoFar = newResponses.filter((r) => r.result === 'correct').length;
      if (correctCountSoFar === 0) {
        await finishTest(newResponses, true, 'no_correct_first_five');
        return;
      }
    }

    if (itemIndex < INITIAL_SOUND_IDENTIFICATION.items.length - 1) {
      setItemIndex((prev) => prev + 1);
    } else {
      await finishTest(newResponses, false, null);
    }
  };

  const finishTest = async (finalResponses: any[], discontinued: boolean, reason: string | null) => {
    setIsSaving(true);
    const correctCount = finalResponses.filter((r) => r.result === 'correct').length;
    const attemptedCount = finalResponses.length;
    
    const taskResult = {
      taskVersion: 'egra-initial-sound-v1',
      responses: finalResponses,
      correctCount,
      attemptedCount,
      totalItems: INITIAL_SOUND_IDENTIFICATION.items.length,
      discontinued,
      discontinuationReason: reason,
    };

    try {
      if (user?.uid) {
        await saveDyslexiaTaskResult(user.uid, null, 'phonemicAwarenessInitialSound', taskResult);
      }
      setTestState('completed');
    } catch (err) {
      Alert.alert("Error", "Could not save results. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const renderNavHeader = (title: string, showBack = false) => (
    <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
      <View style={styles.navBar}>
        {showBack ? (
          <Button 
            variant="ghost" 
            label="" 
            icon={<Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={28} color="#111827" />} 
            onPress={() => router.back()}
            style={{ width: 44, paddingHorizontal: 0, justifyContent: 'center', alignItems: 'center' }}
          />
        ) : (
          <View style={styles.navSpacer} />
        )}
        <Text style={styles.navTitle}>{title}</Text>
        <View style={styles.navSpacer} />
      </View>
    </View>
  );

  if (testState === 'instructions') {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        {renderNavHeader('Sound Awareness', true)}
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 72 }}
          showsVerticalScrollIndicator={true}
          style={{ flex: 1 }}
        >
          <Animated.View entering={FadeInDown.duration(300)} style={{ paddingTop: 16 }}>
            <Text style={styles.instructionHeader}>Assessor Instructions</Text>
            
            <Card variant="elevated" style={styles.instructionBox}>
              <Text style={styles.instructionText}>{INITIAL_SOUND_IDENTIFICATION.instructions}</Text>
              <View style={styles.emphasisRow}>
                <Ionicons name="alert-circle" size={20} color={Colors.primary} />
                <Text style={styles.instructionEmphasis}>Say the word aloud twice. Ask the child to tell you only the first sound.</Text>
              </View>

              {/* Research basis toggle */}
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
                <Text style={styles.researchToggleText}>Research Basis & Scoring</Text>
                <Ionicons name={showResearch ? "chevron-up" : "chevron-down"} size={18} color={Colors.primary} />
              </TouchableOpacity>

              {showResearch && (
                <Animated.View entering={FadeIn.duration(200)} style={styles.researchBox}>
                  <Text style={styles.researchText}>
                    Early phonemic awareness, specifically identifying the initial sound in words, is a robust predictor of subsequent reading acquisition and decoding skills in early elementary grades.
                  </Text>
                </Animated.View>
              )}
            </Card>

            <View style={{ height: 24 }} />
            
            <Button 
              label="Begin Practice" 
              size="lg" 
              onPress={handleStartPractice}
              icon={<Ionicons name="arrow-forward" size={20} color="#FFF" />}
              iconPosition="right"
            />
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  if (testState === 'practice') {
    const currentPractice = INITIAL_SOUND_IDENTIFICATION.practice[practiceIndex];
    const progressPct = ((practiceIndex) / INITIAL_SOUND_IDENTIFICATION.practice.length) * 100;

    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        {renderNavHeader('Practice')}
        
        <View style={styles.progressHeader}>
           <Text style={styles.progressLabel}>Practice Item {practiceIndex + 1} of {INITIAL_SOUND_IDENTIFICATION.practice.length}</Text>
           <ProgressBar progress={progressPct} height={8} />
        </View>

        <Animated.View key={practiceIndex} entering={FadeInDown.duration(250)} style={styles.content}>
          <Card variant="elevated" style={styles.wordCard}>
            <Text style={styles.targetWord}>{currentPractice.word}</Text>
            <View style={styles.soundPill}>
              <Ionicons name="volume-high" size={16} color={Colors.primary} style={{ marginRight: 6 }}/>
              <Text style={styles.expectedSound}>Expected: {currentPractice.expectedSound}</Text>
            </View>
          </Card>

          <Text style={styles.assessorNote}>Help the child understand the task if they answer incorrectly.</Text>

          <View style={styles.flexSpacer} />

          <Button 
            variant="secondary" 
            size="lg" 
            label="Next Practice Item" 
            onPress={handlePracticeResponse} 
          />
        </Animated.View>
      </View>
    );
  }

  if (testState === 'test') {
    const currentItem = INITIAL_SOUND_IDENTIFICATION.items[itemIndex];
    const progressPct = ((itemIndex) / INITIAL_SOUND_IDENTIFICATION.items.length) * 100;

    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        {renderNavHeader('Assessment')}
        
        <View style={styles.progressHeader}>
           <Text style={styles.progressLabel}>Item {itemIndex + 1} of {INITIAL_SOUND_IDENTIFICATION.items.length}</Text>
           <ProgressBar progress={progressPct} height={8} />
        </View>

        <Animated.View key={itemIndex} entering={FadeInDown.duration(200)} style={styles.content}>
          <View style={styles.wordCard}>
            <Text style={styles.targetWord}>{currentItem.word}</Text>
            <View style={styles.soundPill}>
              <Ionicons name="volume-high" size={16} color={Colors.primary} style={{ marginRight: 6 }}/>
              <Text style={styles.expectedSound}>Expected: {currentItem.expectedSound}</Text>
            </View>
          </View>

          <View style={styles.optionsGrid}>
            <TouchableOpacity style={[styles.responseBtn, { backgroundColor: '#22C55E' }]} onPress={() => handleTestResponse('correct')}>
              <Ionicons name="checkmark" size={20} color="#FFFFFF" />
              <Text style={[styles.responseBtnText, { color: '#FFFFFF' }]} numberOfLines={1}>Correct</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.responseBtn, { backgroundColor: '#E11D48' }]} onPress={() => handleTestResponse('incorrect')}>
              <Ionicons name="close" size={20} color="#FFFFFF" />
              <Text style={[styles.responseBtnText, { color: '#FFFFFF' }]} numberOfLines={1}>Incorrect</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.responseBtnFull, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0', borderWidth: 1.5 }]} onPress={() => handleTestResponse('no_response')}>
              <Ionicons name="remove" size={20} color="#475569" />
              <Text style={[styles.responseBtnText, { color: '#475569' }]} numberOfLines={1}>No Response (3s)</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.flexSpacer} />
          {isSaving && <Button label="Saving..." isLoading={true} size="lg" />}
        </Animated.View>
      </View>
    );
  }

  if (testState === 'completed') {
    return (
      <View style={styles.container}>
        <StatusBar style="dark" />
        {renderNavHeader('Done')}
        <Animated.View entering={FadeInDown.duration(350)} style={styles.contentCenter}>
          <View style={styles.successIconCircle}>
            <Ionicons name="checkmark-sharp" size={48} color={Colors.primary} />
          </View>
          <Text style={styles.successTitle}>Task Complete</Text>
          <Text style={styles.successText}>The sound awareness screening responses have been recorded successfully.</Text>
          <Button 
            label="Return to Dashboard" 
            size="lg" 
            style={{ width: '100%', marginTop: 24 }}
            onPress={() => router.replace('/tests/dyslexia/results' as any)}
          />
        </Animated.View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  navBar: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#111827', letterSpacing: -0.3 },
  navSpacer: { width: 44 },
  
  content: { padding: 24, flex: 1 },
  contentCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  flexSpacer: { flex: 1 },

  instructionHeader: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 16, letterSpacing: -0.5 },
  instructionBox: { backgroundColor: '#FFFFFF', marginBottom: 32 },
  instructionText: { fontSize: 16, color: '#4B5563', lineHeight: 26, marginBottom: 20 },
  emphasisRow: { flexDirection: 'row', backgroundColor: '#F0F9F6', padding: 16, borderRadius: 12, alignItems: 'center' },
  instructionEmphasis: { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.primary, marginLeft: 12, lineHeight: 22 },

  researchToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F0F9F6',
    borderRadius: 12,
  },
  researchToggleText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  researchBox: { marginTop: 12, padding: 16, backgroundColor: '#F9FAFB', borderRadius: 12, borderWidth: 1, borderColor: '#F3F4F6' },
  researchText: { fontSize: 14, color: '#4B5563', lineHeight: 22 },

  progressHeader: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 8, backgroundColor: '#FFFFFF' },
  progressLabel: { fontSize: 13, fontWeight: '700', color: '#6B7280', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  
  wordCard: {
    alignItems: 'center', paddingVertical: 48, marginBottom: 32,
    backgroundColor: '#FFFFFF', borderRadius: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
  },
  targetWord: { fontSize: 56, fontWeight: '900', color: '#111827', marginBottom: 24, letterSpacing: -1 },
  soundPill: { flexDirection: 'row', backgroundColor: '#F0F9F6', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, alignItems: 'center' },
  expectedSound: { fontSize: 16, color: Colors.primary, fontWeight: '700' },

  assessorNote: { fontSize: 15, color: '#6B7280', textAlign: 'center', fontWeight: '500' },

  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
  responseBtn: {
    width: (width - 48 - 12) / 2,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 18, borderRadius: 24,
  },
  responseBtnFull: {
    width: '100%',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 16, borderRadius: 24,
  },
  responseBtnText: { fontSize: 17, fontWeight: '700' },

  successIconCircle: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  successTitle: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 12, textAlign: 'center', letterSpacing: -0.5 },
  successText: { fontSize: 16, color: '#4B5563', textAlign: 'center', lineHeight: 24 },
});
