import React, { useState, useRef, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Colors } from '../../../constants/colors';
import { Button } from '../../../components/ui/Button';
import { useAppStore } from '../../../store/useAppStore';
import { saveDyslexiaTaskResult } from '../../../services/firebase/dyslexiaAssessment';
import { ORFForm, getORFFormForChild, ORFQuestion } from '../../../constants/dyslexia/orf';

type ScreenState = 'intro' | 'reading' | 'comprehension' | 'completed';
type WordMark = 'incorrect' | 'self_correct' | null;

export default function OralReadingFluencyScreen() {
  const insets = useSafeAreaInsets();
  const currentProfile = useAppStore(state => state.profile);
  
  const age = currentProfile?.age || 0;
  const gradeStr = currentProfile?.grade || null;
  const gradeMatch = gradeStr ? gradeStr.match(/\d+/) : null;
  const gradeNum = gradeMatch ? parseInt(gradeMatch[0], 10) : (gradeStr && /kindergarten|kg/i.test(gradeStr) ? 1 : null);
  const grade = gradeNum !== null && !isNaN(gradeNum) ? gradeNum : null;
  const form = useMemo(() => getORFFormForChild(age, grade), [age, grade]);

  // Task State
  const [screen, setScreen] = useState<ScreenState>('intro');
  const [isSaving, setIsSaving] = useState(false);
  const [showResearch, setShowResearch] = useState(false);
  const [showControls, setShowControls] = useState(false);

  // Reading State
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  
  const words = form?.words || [];
  
  const [wordMarks, setWordMarks] = useState<Record<number, WordMark>>({});
  const [maxWordReached, setMaxWordReached] = useState<number | null>(null);
  const [isMarkingFinalWord, setIsMarkingFinalWord] = useState(false);

  // Refs for timers
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);

  // Comprehension State
  const [comprehensionResponses, setComprehensionResponses] = useState<Record<string, string>>({});
  const [currentCompIdx, setCurrentCompIdx] = useState(0);
  const [compTimeRemaining, setCompTimeRemaining] = useState(10);
  const compTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [eligibleQuestions, setEligibleQuestions] = useState<ORFQuestion[]>([]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (compTimerRef.current) clearInterval(compTimerRef.current);
    };
  }, []);

  // Timer logic for Reading screen
  useEffect(() => {
    if (screen === 'reading' && isActive && form) {
      if (form.administrationMode === 'TIMED_60S') {
        timerRef.current = setInterval(() => {
          setTimeRemaining((prev) => {
            if (prev <= 1) {
              handleFinishReading(true);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      } else {
        if (!startTimeRef.current) {
          startTimeRef.current = Date.now();
        }
        timerRef.current = setInterval(() => {
          if (startTimeRef.current) {
            setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
          }
        }, 1000);
      }
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [screen, isActive, form]);

  const handleStartReading = () => {
    setScreen('reading');
    setIsActive(true);
  };

  const handleWordTap = (index: number) => {
    if (isMarkingFinalWord) {
      setMaxWordReached(index);
      setIsMarkingFinalWord(false);
      return;
    }

    setWordMarks(prev => {
      const current = prev[index];
      const next = { ...prev };
      
      if (!current) {
        next[index] = 'incorrect';
      } else if (current === 'incorrect') {
        next[index] = 'self_correct';
      } else {
        delete next[index];
      }
      return next;
    });

    // Auto-update max word reached if we tap past it (and not explicitly set yet)
    if (maxWordReached === null || index > maxWordReached) {
      setMaxWordReached(index);
    }
  };

  const handleEarlyStop = () => {
    Alert.alert(
      "Early Stop",
      "Are you sure you want to stop the test early? (e.g., child could not read any words on the first line)",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Stop Test", 
          style: "destructive", 
          onPress: () => {
            setMaxWordReached(0); 
            handleFinishReading(false, true);
          } 
        }
      ]
    );
  };

  const handleFinishReading = (autoTimeout: boolean = false, earlyStop: boolean = false) => {
    const isTimed = form?.administrationMode === 'TIMED_60S';
    
    if ((autoTimeout || (isTimed && timeRemaining === 0)) && maxWordReached === null && !earlyStop) {
      setIsActive(false);
      if (timerRef.current) clearInterval(timerRef.current);
      Alert.alert(
        "Time's Up!",
        "Please tap the last word the child read before proceeding to comprehension.",
        [{ text: "OK", onPress: () => setIsMarkingFinalWord(true) }]
      );
      return;
    }

    if (!autoTimeout && maxWordReached === null && !earlyStop) {
      setIsActive(false);
      if (timerRef.current) clearInterval(timerRef.current);
      Alert.alert(
        "No Words Marked",
        "Did the child finish reading the entire passage?",
        [
          { 
            text: "No, let me mark where they stopped", 
            style: "cancel",
            onPress: () => setIsMarkingFinalWord(true)
          },
          { 
            text: "Yes, they finished", 
            onPress: () => processFinishReading(words.length - 1)
          }
        ]
      );
      return;
    }

    processFinishReading(earlyStop ? -1 : maxWordReached);
  };

  const processFinishReading = (finalMax: number | null) => {
    if (finalMax === null && words.length > 0) {
      finalMax = words.length - 1;
    }
    setMaxWordReached(finalMax);

    // Setup comprehension
    if (form) {
      const eligible = form.questions.filter(q => {
        if (q.targetWordIndex !== undefined && finalMax !== null) {
          return finalMax >= q.targetWordIndex;
        }
        return true;
      });
      setEligibleQuestions(eligible);
    }
    
    setScreen('comprehension');
  };

  // Comprehension timer logic
  useEffect(() => {
    if (screen === 'comprehension' && eligibleQuestions.length > 0 && currentCompIdx < eligibleQuestions.length) {
      setCompTimeRemaining(10);
      if (compTimerRef.current) clearInterval(compTimerRef.current);
      
      compTimerRef.current = setInterval(() => {
        setCompTimeRemaining(prev => {
          if (prev <= 1) {
            handleQuestionResponse(eligibleQuestions[currentCompIdx].id, 'no_response');
            return 10;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (compTimerRef.current) clearInterval(compTimerRef.current);
    };
  }, [screen, currentCompIdx, eligibleQuestions]);

  const handleQuestionResponse = (qId: string, status: string) => {
    if (compTimerRef.current) clearInterval(compTimerRef.current);
    
    const newResponses = {
      ...comprehensionResponses,
      [qId]: status
    };
    
    setComprehensionResponses(newResponses);

    if (currentCompIdx < eligibleQuestions.length - 1) {
      setCurrentCompIdx(prev => prev + 1);
    } else {
      saveAndComplete(newResponses);
    }
  };

  const saveAndComplete = async (finalResponses = comprehensionResponses) => {
    if (!currentProfile || !form) return;
    setIsSaving(true);
    try {
      const userId = useAppStore.getState().user?.uid || 'temp-id'; // Fallback
      
      const isTimed = form.administrationMode === 'TIMED_60S';
      const finalTime = isTimed ? (60 - timeRemaining) : elapsedSeconds;
      
      const wordsAttempted = (maxWordReached !== null ? maxWordReached : -1) + 1;
      
      let incorrectCount = 0;
      let selfCorrectCount = 0;
      Object.keys(wordMarks).forEach(k => {
        const idx = parseInt(k, 10);
        if (idx <= (maxWordReached ?? -1)) {
          if (wordMarks[idx] === 'incorrect') incorrectCount++;
          if (wordMarks[idx] === 'self_correct') selfCorrectCount++;
        }
      });
      
      const correctWords = Math.max(0, wordsAttempted - incorrectCount);
      const rate = finalTime > 0 ? Number(((correctWords / finalTime) * 60).toFixed(2)) : 0;

      await saveDyslexiaTaskResult(userId, null, 'oralReadingFluency', {
        timestamp: new Date().toISOString(),
        formId: form.formId,
        age: age,
        grade: grade,
        totalErrors: incorrectCount,
        selfCorrections: selfCorrectCount,
        wordsAttempted: wordsAttempted,
        maxWordReached: maxWordReached,
        timeElapsedSeconds: finalTime,
        rateWCPM: rate,
        timed: isTimed,
        comprehensionResponses: finalResponses,
        totalItems: form.passage.split(/\s+/).length,
      });
    } catch (err) {
      console.error("Error saving ORF:", err);
    } finally {
      setIsSaving(false);
      setScreen('completed');
    }
  };

  // ─────────────────────────────────────────────────
  // UNSUPPORTED / MISSING GRADE SCREEN
  // ─────────────────────────────────────────────────
  if (!form) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn}>
              <Ionicons name="arrow-back" size={24} color="#374151" />
            </TouchableOpacity>
            <Text style={styles.navTitle}>Oral Reading Fluency</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>
        <View style={styles.errorContent}>
          <View style={styles.errorIconCircle}>
              <Ionicons name="alert-circle-outline" size={64} color="#DC2626" />
          </View>
          <Text style={styles.errorTitle}>Screening Not Available</Text>
          <Text style={styles.errorText}>
            This reading task requires the child's age and grade level to select the appropriate text.
            Please ensure grade information is added to the profile for children 9-13.
          </Text>
          <Button label="Return" variant="secondary" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // INTRO SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'intro') {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn}>
              <Ionicons name="arrow-back" size={24} color="#374151" />
            </TouchableOpacity>
            <Text style={styles.navTitle}>Oral Reading Fluency</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 100 }}>
          <Text style={styles.sectionTitle}>Oral Reading Fluency</Text>
          <Text style={styles.sectionSubtitle}>Assessing reading accuracy and rate.</Text>

          <View style={[styles.infoBanner, { marginTop: 24 }]}>
            <Ionicons name="information-circle" size={24} color="#196450" />
            <Text style={styles.infoBannerText}>
              {form.administrationMode === 'TIMED_60S' 
                ? "This is a timed task. The child has 60 seconds to read the passage."
                : "This is not time-limited; actual elapsed reading duration is recorded."}
            </Text>
          </View>

          <Text style={styles.instructionTitle}>Administration Rules:</Text>
          
          <View style={styles.instructionNote}>
            <MaterialCommunityIcons name="numeric-1-circle" size={20} color={Colors.primary} />
            <Text style={styles.instructionNoteText}>
              <Text style={{fontWeight: '700'}}>Hesitation:</Text> If the child hesitates for 3 seconds, point to the next word and mark the hesitated word as incorrect.
            </Text>
          </View>

          <View style={styles.instructionNote}>
            <MaterialCommunityIcons name="numeric-2-circle" size={20} color={Colors.primary} />
            <Text style={styles.instructionNoteText}>
              <Text style={{fontWeight: '700'}}>Marking Words:</Text> Tap a word once to mark it <Text style={{color: '#DC2626', fontWeight: 'bold'}}>Incorrect</Text>. Tap it again to mark it as <Text style={{color: '#10B981', fontWeight: 'bold'}}>Self-Corrected</Text>. Do not tap words that are read correctly.
            </Text>
          </View>

          <TouchableOpacity style={[styles.researchToggle, { width: '100%', marginTop: 16 }]} onPress={() => setShowControls(v => !v)} activeOpacity={0.7}>
            <Text style={styles.researchToggleText}>Assessor Controls</Text>
            <Ionicons name={showControls ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
          </TouchableOpacity>

          {showControls && (
            <Animated.View entering={FadeInDown.duration(250)} style={{ width: '100%', marginTop: 8 }}>
              <View style={styles.instructionNote}>
                <Ionicons name="flag-outline" size={20} color="#4B5563" />
                <Text style={styles.instructionNoteText}>
                  <Text style={{fontWeight: '700'}}>Mark Final Word:</Text> Tap this button, then tap the last word the child attempted. Use this if the 60s timer runs out or if they finish early.
                </Text>
              </View>

              {form.administrationMode === 'TIMED_60S' && (
                <View style={styles.instructionNote}>
                  <Ionicons name="stop-circle-outline" size={20} color="#DC2626" />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Early Stop (EGRA 6-8 only):</Text> Tap this button to instantly end the test if the child cannot read any words correctly on the very first line.
                  </Text>
                </View>
              )}

              <View style={styles.instructionNote}>
                <Ionicons name="arrow-forward-circle-outline" size={20} color={Colors.primary} />
                <Text style={styles.instructionNoteText}>
                  <Text style={{fontWeight: '700'}}>Proceed to Comprehension:</Text> Tap this button when the child has completely finished reading the passage to begin the Q&A phase.
                </Text>
              </View>
            </Animated.View>
          )}

          <TouchableOpacity style={[styles.researchToggle, { width: '100%', marginTop: 16 }]} onPress={() => setShowResearch(v => !v)} activeOpacity={0.7}>
            <Text style={styles.researchToggleText}>Research basis</Text>
            <Ionicons name={showResearch ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
          </TouchableOpacity>

          {showResearch && (
            <Animated.View entering={FadeInDown.duration(250)} style={[styles.researchBox, { width: '100%' }]}>
              <Text style={styles.researchText}>
                {form.sourceType === 'EGRA' 
                  ? 'This screening activity is based on standard early grade reading assessments used globally to evaluate foundational literacy.'
                  : 'This screening activity utilizes reading passages aligned with standard educational benchmarks for fluency and comprehension.'}
              </Text>
              <View style={styles.researchDivider} />
              <View style={styles.researchRow}>
                <Text style={styles.researchLabel}>Task</Text>
                <Text style={styles.researchValue}>Oral Reading Fluency</Text>
              </View>
              <View style={styles.researchRow}>
                <Text style={styles.researchLabel}>Toolkit</Text>
                <Text style={styles.researchValue}>{form.sourceType === 'EGRA' ? 'EGRA ORF' : 'Achieve the Core ORF'}</Text>
              </View>
              <View style={styles.researchRow}>
                <Text style={styles.researchLabel}>Publisher</Text>
                <Text style={styles.researchValue}>{form.sourceMetadata.organization}</Text>
              </View>
              <View style={styles.researchRow}>
                <Text style={styles.researchLabel}>Source</Text>
                <Text style={styles.researchValue}>{form.sourceMetadata.document}</Text>
              </View>
              <Text style={[styles.researchText, { marginTop: 10, fontSize: 12, color: '#9CA3AF' }]}>
                NeuroTrack is not endorsed by or affiliated with the authors. This activity does not diagnose dyslexia.
              </Text>
            </Animated.View>
          )}

          <View style={[styles.ctaShadow, { width: '100%', marginTop: 32 }]}>
            <TouchableOpacity style={styles.ctaButton} onPress={handleStartReading} activeOpacity={0.87}>
              <Text style={styles.ctaButtonText}>Start Reading</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFF" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // READING SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'reading') {
    return (
      <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
        <StatusBar style="dark" />
        
        {/* Header with Timer */}
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
          <View style={taskStyles.headerRow}>
            <Text style={taskStyles.headerTitle}>{form.title}</Text>
            <View style={taskStyles.timerBadge}>
              <Ionicons name="time-outline" size={16} color="#374151" />
              <Text style={taskStyles.timerText}>
                {form.administrationMode === 'TIMED_60S' 
                  ? `00:${timeRemaining.toString().padStart(2, '0')}`
                  : `00:${elapsedSeconds.toString().padStart(2, '0')}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Passage */}
        <ScrollView contentContainerStyle={taskStyles.passageContainer}>
          {isMarkingFinalWord ? (
            <View style={[styles.infoBanner, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
              <Ionicons name="information-circle" size={24} color="#B45309" />
              <Text style={[styles.infoBannerText, { color: '#B45309' }]}>
                Tap the last word the child attempted.
              </Text>
            </View>
          ) : (
            <Text style={taskStyles.passageInstruction}>
              Tap once for Incorrect, twice for Self-Corrected.
            </Text>
          )}
          
          <View style={taskStyles.wordFlow}>
            {words.map((word: string, index: number) => {
              const mark = wordMarks[index];
              const isFinal = maxWordReached === index;
              return (
                <TouchableOpacity 
                  key={index} 
                  onPress={() => handleWordTap(index)}
                  activeOpacity={0.7}
                  style={[
                    taskStyles.wordWrap, 
                    mark === 'incorrect' && taskStyles.wordWrapError,
                    mark === 'self_correct' && taskStyles.wordWrapSelfCorrect,
                    isFinal && taskStyles.wordWrapFinal
                  ]}
                >
                  <Text style={[
                    taskStyles.wordText, 
                    mark === 'incorrect' && taskStyles.wordTextError,
                    mark === 'self_correct' && taskStyles.wordTextSelfCorrect
                  ]}>
                    {word}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Bottom Control */}
        <View style={taskStyles.bottomControl}>
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
            <TouchableOpacity 
              style={[taskStyles.secBtn, isMarkingFinalWord && { backgroundColor: '#E2E8F0' }]} 
              onPress={() => setIsMarkingFinalWord(!isMarkingFinalWord)}
            >
              <Ionicons name="flag-outline" size={18} color="#4B5563" />
              <Text style={taskStyles.secBtnText}>Mark Final Word</Text>
            </TouchableOpacity>
            
            {form.administrationMode === 'TIMED_60S' && (
              <TouchableOpacity style={taskStyles.secBtn} onPress={handleEarlyStop}>
                <Ionicons name="stop-circle-outline" size={18} color="#DC2626" />
                <Text style={[taskStyles.secBtnText, { color: '#DC2626' }]}>Early Stop</Text>
              </TouchableOpacity>
            )}
          </View>

          <Button 
            label="Proceed to Comprehension"
            onPress={() => handleFinishReading(false)} 
            size="lg"
          />
        </View>
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // COMPREHENSION SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'comprehension') {
    if (eligibleQuestions.length === 0) {
      return (
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <StatusBar style="dark" />
          <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
            <View style={styles.navBar}>
              <View style={styles.navSpacer} />
              <Text style={styles.navTitle}>Comprehension</Text>
              <View style={styles.navSpacer} />
            </View>
          </View>
          <View style={{ padding: 24, flex: 1, justifyContent: 'center' }}>
            <View style={styles.infoBanner}>
              <Ionicons name="information-circle" size={24} color="#196450" />
              <Text style={styles.infoBannerText}>
                No comprehension questions available because the child did not read far enough into the passage.
              </Text>
            </View>
            <Button label={isSaving ? "Saving..." : "Complete Task"} onPress={() => saveAndComplete()} disabled={isSaving} />
          </View>
        </View>
      );
    }

    const q = eligibleQuestions[currentCompIdx];
    
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <View style={styles.navSpacer} />
            <Text style={styles.navTitle}>Comprehension</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 100 }}>
          <Text style={styles.sectionTitle}>Checking for Understanding</Text>
          <Text style={styles.sectionSubtitle}>
            Read each question aloud to the child. Do not show them the passage. Do not repeat the question.
          </Text>

          <View style={compStyles.progressRow}>
            <Text style={compStyles.progressText}>Question {currentCompIdx + 1} of {eligibleQuestions.length}</Text>
            <View style={compStyles.compTimerBadge}>
              <Ionicons name="time-outline" size={14} color={compTimeRemaining <= 3 ? '#DC2626' : '#374151'} />
              <Text style={[compStyles.compTimerText, compTimeRemaining <= 3 && { color: '#DC2626' }]}>
                {compTimeRemaining}s
              </Text>
            </View>
          </View>

          <Animated.View key={q.id} entering={FadeInDown.duration(200)} style={compStyles.questionCard}>
            <Text style={compStyles.questionText}>"{q.question}"</Text>
            
            {q.acceptableAnswers && q.acceptableAnswers.length > 0 && (
              <View style={compStyles.answersBox}>
                <Text style={compStyles.answersLabel}>Acceptable answers:</Text>
                {q.acceptableAnswers.map((ans: string, i: number) => (
                  <Text key={i} style={compStyles.answerItem}>• {ans}</Text>
                ))}
              </View>
            )}

            {q.isSubjective ? (
              <View style={compStyles.subjectiveRow}>
                <TouchableOpacity 
                  style={[compStyles.subBtn, comprehensionResponses[q.id] === 'demonstrated' && compStyles.subBtnActive]}
                  onPress={() => handleQuestionResponse(q.id, 'demonstrated')}
                >
                  <Text style={[compStyles.subBtnText, comprehensionResponses[q.id] === 'demonstrated' && {color: '#FFF'}]}>Demonstrated</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[compStyles.subBtn, comprehensionResponses[q.id] === 'partial' && compStyles.subBtnActive]}
                  onPress={() => handleQuestionResponse(q.id, 'partial')}
                >
                  <Text style={[compStyles.subBtnText, comprehensionResponses[q.id] === 'partial' && {color: '#FFF'}]}>Partial</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[compStyles.subBtn, comprehensionResponses[q.id] === 'none' && compStyles.subBtnActive]}
                  onPress={() => handleQuestionResponse(q.id, 'none')}
                >
                  <Text style={[compStyles.subBtnText, comprehensionResponses[q.id] === 'none' && {color: '#FFF'}]}>Did Not Dem.</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[compStyles.subBtn, compStyles.responseBtnNoResponse, comprehensionResponses[q.id] === 'no_response' && { backgroundColor: '#4B5563', borderColor: '#4B5563' }]}
                  onPress={() => handleQuestionResponse(q.id, 'no_response')}
                >
                  <Text style={[compStyles.subBtnText, comprehensionResponses[q.id] === 'no_response' && {color: '#FFF'}]}>No Resp.</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={compStyles.responseRow}>
                <TouchableOpacity 
                  style={[compStyles.responseBtn, compStyles.responseBtnCorrect]}
                  onPress={() => handleQuestionResponse(q.id, 'correct')}
                >
                  <Ionicons name="checkmark" size={16} color="#10B981" />
                  <Text style={compStyles.responseBtnText}>Correct</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[compStyles.responseBtn, compStyles.responseBtnIncorrect]}
                  onPress={() => handleQuestionResponse(q.id, 'incorrect')}
                >
                  <Ionicons name="close" size={16} color="#EF4444" />
                  <Text style={compStyles.responseBtnText}>Incorrect</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[compStyles.responseBtn, compStyles.responseBtnNoResponse]}
                  onPress={() => handleQuestionResponse(q.id, 'no_response')}
                >
                  <Text style={compStyles.responseBtnText}>No Resp.</Text>
                </TouchableOpacity>
              </View>
            )}
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // COMPLETED SCREEN — White summary (like word/nonword)
  // ─────────────────────────────────────────────────
  if (screen === 'completed') {
    const handleContinue = () => {
      if (age >= 7 && age <= 11) {
        router.replace('/tests/dyslexia/spelling' as any);
      } else {
        router.replace('/tests/dyslexia/results' as any);
      }
    };

    const wordsAttempted = (maxWordReached !== null ? maxWordReached : -1) + 1;
    let incorrectCount = 0;
    Object.keys(wordMarks).forEach(k => {
      if (parseInt(k, 10) <= (maxWordReached ?? -1) && wordMarks[parseInt(k, 10)] === 'incorrect') {
        incorrectCount++;
      }
    });
    const correctWords = Math.max(0, wordsAttempted - incorrectCount);
    
    // Calculate final time used
    const isTimed = form?.administrationMode === 'TIMED_60S';
    const finalTime = isTimed ? (60 - timeRemaining) : elapsedSeconds;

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

        <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingVertical: 24 }}>
          <Animated.View entering={FadeInDown.duration(300)} style={{ width: '100%', alignItems: 'center' }}>
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark-sharp" size={52} color={Colors.primary} />
            </View>

            <Text style={[styles.sectionTitle, { textAlign: 'center' }]}>Oral Reading Fluency Complete</Text>
            <Text style={[styles.sectionSubtitle, { textAlign: 'center', marginBottom: 28 }]}>
              Well done completing this activity.
            </Text>

            <View style={[styles.infoBanner, { width: '100%' }]}>
              <Ionicons name="analytics-outline" size={20} color={Colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoBannerText}>
                  <Text style={{ fontWeight: '800' }}>{correctWords}</Text> words read correctly · <Text style={{ fontWeight: '800' }}>{finalTime}s</Text> used
                </Text>
                {finalTime > 0 && (
                  <Text style={[styles.infoBannerText, { marginTop: 4 }]}>
                    <Text style={{ fontWeight: '800' }}>{Number(((correctWords / finalTime) * 60).toFixed(2))}</Text> CWPM
                  </Text>
                )}
              </View>
            </View>

            {/* Research basis */}
            <TouchableOpacity style={[styles.researchToggle, { width: '100%', marginTop: 16 }]} onPress={() => setShowResearch(v => !v)} activeOpacity={0.7}>
              <Text style={styles.researchToggleText}>Research basis</Text>
              <Ionicons name={showResearch ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
            </TouchableOpacity>

            {showResearch && form && (
              <Animated.View entering={FadeInDown.duration(250)} style={[styles.researchBox, { width: '100%' }]}>
                <Text style={styles.researchText}>
                  {form.sourceType === 'EGRA' 
                    ? 'This screening activity is based on standard early grade reading assessments used globally to evaluate foundational literacy.'
                    : 'This screening activity utilizes reading passages aligned with standard educational benchmarks for fluency and comprehension.'}
                </Text>
                <View style={styles.researchDivider} />
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Task</Text>
                  <Text style={styles.researchValue}>Oral Reading Fluency</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Toolkit</Text>
                  <Text style={styles.researchValue}>{form.sourceType === 'EGRA' ? 'EGRA ORF' : 'Achieve the Core ORF'}</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Publisher</Text>
                  <Text style={styles.researchValue}>{form.sourceMetadata.organization}</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Source</Text>
                  <Text style={styles.researchValue}>{form.sourceMetadata.document}</Text>
                </View>
                <Text style={[styles.researchText, { marginTop: 10, fontSize: 12, color: '#9CA3AF' }]}>
                  NeuroTrack is not endorsed by or affiliated with the authors. This activity does not diagnose dyslexia.
                </Text>
              </Animated.View>
            )}

            <View style={[styles.ctaShadow, { width: '100%', marginTop: 32 }]}>
              <TouchableOpacity style={styles.ctaButton} activeOpacity={0.87} onPress={handleContinue}>
                <Text style={styles.ctaButtonText}>
                  {age >= 7 && age <= 11 ? 'Continue to Spelling Word' : 'View Results'}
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

const styles = StyleSheet.create({
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },
  
  errorContent: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  errorIconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  errorTitle: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 12 },
  errorText: { fontSize: 16, color: '#4B5563', textAlign: 'center', lineHeight: 24, marginBottom: 32 },

  sectionTitle: { fontSize: 24, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5, marginBottom: 6 },
  sectionSubtitle: { fontSize: 14, color: '#666', fontWeight: '500', marginBottom: 12 },
  
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9', borderRadius: 14, padding: 16, marginBottom: 24, gap: 12 },
  infoBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: '#196450', lineHeight: 20 },

  instructionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 16 },
  instructionNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: '#F8F9FF', borderRadius: 10, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E0E7FF' },
  instructionNoteText: { flex: 1, fontSize: 14, color: '#4B5563', lineHeight: 20 },

  ctaShadow: { backgroundColor: '#FFFFFF', borderRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  ctaButton: { backgroundColor: Colors.primary, borderRadius: 24, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  
  centerContent: { alignItems: 'center', paddingVertical: 20 },
  successIconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  successTitle: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 24 },

  statsCard: { width: '100%', backgroundColor: '#F9FAFB', borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB', padding: 20, marginBottom: 24 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  statLabel: { fontSize: 15, fontWeight: '500', color: '#4B5563' },
  statValue: { fontSize: 16, fontWeight: '700', color: '#111827' },

  researchToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12 },
  researchToggleText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  researchBox: { backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16, marginTop: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  researchRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  researchLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', width: 90 },
  researchValue: { fontSize: 12, color: '#374151', flex: 1 },
  researchText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  researchDivider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 12 },
});

const taskStyles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827', flex: 1 },
  timerBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F3F4F6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  timerText: { fontSize: 15, fontWeight: '600', color: '#374151', fontVariant: ['tabular-nums'] },
  
  passageContainer: { padding: 20, paddingBottom: 100 },
  passageInstruction: { fontSize: 14, color: '#6B7280', marginBottom: 20, fontStyle: 'italic', textAlign: 'center' },
  
  wordFlow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wordWrap: { paddingHorizontal: 6, paddingVertical: 4, borderRadius: 6, maxWidth: '100%' },
  wordWrapError: { backgroundColor: '#FEE2E2' },
  wordWrapSelfCorrect: { backgroundColor: '#D1FAE5' },
  wordWrapFinal: { borderWidth: 2, borderColor: '#3B82F6' },
  wordText: { fontSize: 24, fontWeight: '500', color: '#111827', lineHeight: 36, flexShrink: 1 },
  wordTextError: { color: '#DC2626', textDecorationLine: 'line-through' },
  wordTextSelfCorrect: { color: '#059669', fontStyle: 'italic' },

  bottomControl: { padding: 16, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  secBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  secBtnText: { fontSize: 14, fontWeight: '600', color: '#4B5563' }
});

const compStyles = StyleSheet.create({
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  progressText: { fontSize: 14, fontWeight: '700', color: Colors.primary, textTransform: 'uppercase' },
  compTimerBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F3F4F6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  compTimerText: { fontSize: 13, fontWeight: '600', color: '#374151', fontVariant: ['tabular-nums'] },

  questionCard: { backgroundColor: '#F9FAFB', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', padding: 16, marginBottom: 16 },
  questionText: { fontSize: 18, fontWeight: '600', color: '#111827', lineHeight: 26, marginBottom: 16 },
  
  answersBox: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 8, marginBottom: 20, borderWidth: 1, borderColor: '#F3F4F6' },
  answersLabel: { fontSize: 12, fontWeight: '600', color: '#6B7280', marginBottom: 6 },
  answerItem: { fontSize: 15, color: '#4B5563', marginBottom: 4 },
  
  responseRow: { flexDirection: 'row', gap: 8 },
  responseBtn: { flex: 1, paddingVertical: 12, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF', alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 },
  responseBtnText: { fontSize: 14, fontWeight: '600', color: '#374151' },
  
  responseBtnCorrect: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  responseBtnIncorrect: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  responseBtnNoResponse: { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' },
  
  subjectiveRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  subBtn: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  subBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  subBtnText: { fontSize: 13, fontWeight: '600', color: '#374151' },
});
