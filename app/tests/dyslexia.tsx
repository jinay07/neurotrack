import { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Colors } from '../../constants/colors';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { analyzeDyslexia } from '../../services/scoring/dyslexia';
import { transcribeAudio } from '../../services/gemini';
import { useAppStore } from '../../store/useAppStore';
import { READING_PASSAGES, SPELLING_WORDS } from '../../constants/questions';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export default function DyslexiaScreen() {
  const [activeTab, setActiveTab] = useState<'reading' | 'spelling'>('reading');
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);

  // Data State
  const [transcription, setTranscription] = useState('');
  const [spellingAnswers, setSpellingAnswers] = useState<string[]>(Array(5).fill(''));
  const [revealedSpellingIndex, setRevealedSpellingIndex] = useState<number | null>(null);

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, setLatestResult } = useAppStore();

  const scrollViewRef = useRef<ScrollView>(null);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const isYoung = (profile?.age || 6) < 8;
  const isMiddle = (profile?.age || 6) >= 8 && (profile?.age || 6) < 12;
  const passageKey = isYoung ? 'young' : isMiddle ? 'middle' : 'older';

  const expectedText = READING_PASSAGES[passageKey].text;
  const currentSpellingWords = SPELLING_WORDS[passageKey].slice(0, 5);

  useEffect(() => {
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status === 'granted') {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
        const { recording } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY
        );
        setRecording(recording);
        setIsRecording(true);
      } else {
        Alert.alert('Permission needed', 'Please grant microphone access to take the reading test.');
      }
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    setIsRecording(false);
    setIsProcessing(true);

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);

      if (uri) {
        const base64Audio = await FileSystem.readAsStringAsync(uri, {
          encoding: 'base64' as any,
        });

        const text = await transcribeAudio(base64Audio);
        setTranscription(text);
        Alert.alert('Audio Processed', 'Reading test captured successfully! Now complete the spelling test.');
        setActiveTab('spelling');
      }
    } catch (error) {
      console.error('Processing error:', error);
      Alert.alert('Speech Processing Failed', 'Could not accurately transcribe that audio. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = async () => {
    if (!transcription) {
      Alert.alert('Incomplete', 'Please complete the reading test first.');
      return;
    }

    const answeredCount = spellingAnswers.filter(a => a.trim().length > 0).length;
    if (answeredCount < 3) {
      Alert.alert('Incomplete', 'Please answer at least 3 spelling questions.');
      return;
    }

    if (!user) return;
    setIsProcessing(true);

    try {
      const result = await analyzeDyslexia(
        transcription,
        expectedText,
        currentSpellingWords,
        spellingAnswers
      );

      setLatestResult(result);
      router.replace({ pathname: '/results/[disorder]', params: { disorder: 'dyslexia' } } as any);
    } catch (error: any) {
      Alert.alert('Analysis Error', error.message);
      setIsProcessing(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Native-style nav header: status bar inset + fixed 44pt bar */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="chevron-back" size={26} color="#111" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>Dyslexia Screening</Text>
          <View style={styles.navSpacer} />
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120 }}
        showsVerticalScrollIndicator={true}
        style={{ flex: 1, backgroundColor: '#FFFFFF' }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Section heading */}
        <View style={{ marginTop: 16, marginBottom: 20 }}>
          <Text style={styles.sectionTitle}>Reading & Spelling Analysis</Text>
          <Text style={styles.sectionSubtitle}>Complete both steps for accurate screening</Text>
        </View>

        {/* Info banner — dashboard giftBanner style */}
        <View style={styles.infoBanner}>
          <MaterialCommunityIcons name="information-outline" size={18} color="#196450" />
          <Text style={styles.infoBannerText}>
            Ask your child to read the passage aloud clearly, then complete the spelling words below.
          </Text>
        </View>

        {/* Tab switcher — matches dysgraphia tab pattern */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'reading' && styles.tabActive]}
            onPress={() => setActiveTab('reading')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="mic-outline"
              size={16}
              color={activeTab === 'reading' ? '#FFFFFF' : '#888'}
            />
            <Text style={[styles.tabText, activeTab === 'reading' && styles.tabTextActive]}>
              1. Reading
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'spelling' && styles.tabActive]}
            onPress={() => setActiveTab('spelling')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="pencil-outline"
              size={16}
              color={activeTab === 'spelling' ? '#FFFFFF' : '#888'}
            />
            <Text style={[styles.tabText, activeTab === 'spelling' && styles.tabTextActive]}>
              2. Spelling
            </Text>
          </TouchableOpacity>
        </View>

        {/* Reading Tab */}
        {activeTab === 'reading' ? (
          <View>
            {/* Passage card — shadow + inner pattern */}
            <View style={{ marginBottom: 20 }}>
              <View style={styles.cardShadow}>
                <View style={styles.cardInner}>

                  {/* Card header */}
                  <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderIcon}>
                      <MaterialCommunityIcons name="book-open-variant" size={22} color="#2E7D32" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Text style={styles.cardHeaderTitle}>Read Aloud</Text>
                      <Text style={styles.cardHeaderSub}>Read the passage clearly into the mic</Text>
                    </View>
                    {transcription ? (
                      <View style={styles.doneBadge}>
                        <Ionicons name="checkmark-circle" size={14} color="#196450" />
                        <Text style={styles.doneBadgeText}>Done</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Passage text */}
                  <View style={styles.passageContainer}>
                    <Text style={styles.passageLabel}>Read This Passage:</Text>
                    <View style={styles.passageBox}>
                      <Text style={styles.passageText}>{expectedText}</Text>
                    </View>
                  </View>

                  {/* Record button */}
                  <View style={styles.recordSection}>
                    <TouchableOpacity
                      onPress={isRecording ? stopRecording : startRecording}
                      disabled={isProcessing}
                      activeOpacity={0.85}
                      style={[
                        styles.recordButton,
                        isRecording && styles.recordButtonActive,
                        isProcessing && styles.recordButtonProcessing,
                      ]}
                    >
                      <Ionicons
                        name={isProcessing ? 'hourglass-outline' : isRecording ? 'stop' : 'mic'}
                        size={28}
                        color="#FFFFFF"
                      />
                    </TouchableOpacity>
                    <Text style={styles.recordLabel}>
                      {isProcessing
                        ? 'Processing Audio...'
                        : isRecording
                          ? 'Recording... Tap to Stop'
                          : transcription
                            ? 'Recording Saved ✅'
                            : 'Tap to Start Recording'}
                    </Text>
                    {isRecording && (
                      <View style={styles.recordingIndicator}>
                        <View style={styles.recordingDot} />
                        <Text style={styles.recordingText}>Live</Text>
                      </View>
                    )}
                  </View>

                </View>
              </View>
            </View>

            {/* Tip banner */}
            <View style={styles.tipBanner}>
              <MaterialCommunityIcons name="star-four-points-outline" size={16} color="#196450" />
              <Text style={styles.tipText}>
                Ensure a quiet environment and speak at a natural pace for the most accurate analysis.
              </Text>
            </View>
          </View>
        ) : (
          /* Spelling Tab */
          <View>
            <View style={{ marginBottom: 20 }}>
              <View style={styles.cardShadow}>
                <View style={styles.cardInner}>

                  {/* Card header */}
                  <View style={styles.cardHeader}>
                    <View style={[styles.cardHeaderIcon, styles.cardHeaderIconSpelling]}>
                      <MaterialCommunityIcons name="format-letter-case" size={22} color="#2E7D32" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Text style={styles.cardHeaderTitle}>Spelling Words</Text>
                      <Text style={styles.cardHeaderSub}>Type each word as spoken aloud</Text>
                    </View>
                  </View>

                  {/* Instruction row */}
                  <View style={styles.spellingInstruction}>
                    <MaterialCommunityIcons name="account-voice" size={16} color="#888" />
                    <Text style={styles.spellingInstructionText}>
                      Parent or teacher reads each word aloud — child types the answer below.
                    </Text>
                  </View>

                  {/* Spelling inputs — only current + next 1 visible */}
                  <View style={styles.spellingList}>
                    {currentSpellingWords.map((word, index) => {
                      const isVisible = index <= focusedIndex + 1;
                      const isNext = index === focusedIndex + 1;
                      if (!isVisible) return null;
                      return (
                        <View
                          key={index}
                          style={[
                            styles.spellingRow,
                            isNext && styles.spellingRowNext,
                          ]}
                        >
                          <View style={styles.spellingInputWrapper}>
                            <View style={styles.spellingHeaderRow}>
                              <View style={[styles.stepBullet, isNext && styles.stepBulletDim]}>
                                <Text style={[styles.stepBulletText, isNext && styles.stepBulletTextDim]}>{index + 1}</Text>
                              </View>
                              <TouchableOpacity 
                                style={styles.spellingWordContainer}
                                onPress={() => setRevealedSpellingIndex(revealedSpellingIndex === index ? null : index)}
                                activeOpacity={0.7}
                              >
                                <Ionicons 
                                  name={revealedSpellingIndex === index ? "eye-outline" : "eye-off-outline"} 
                                  size={14} 
                                  color="#196450" 
                                />
                                <Text style={styles.spellingWordLabel}>
                                  {revealedSpellingIndex === index ? `Read Aloud: ` : "Tap to show word"}
                                </Text>
                                {revealedSpellingIndex === index && (
                                  <Text style={styles.spellingWordTarget}>{word}</Text>
                                )}
                              </TouchableOpacity>
                            </View>
                            
                            <TextInput
                              ref={(el) => { inputRefs.current[index] = el; }}
                            style={[styles.spellingInput, isNext && styles.spellingInputDim]}
                            placeholder="Type word here..."
                            placeholderTextColor="#BDBDBD"
                            value={spellingAnswers[index]}
                            autoCapitalize="none"
                            editable={!isNext}
                            returnKeyType={index < currentSpellingWords.length - 1 ? 'next' : 'done'}
                            onSubmitEditing={() => {
                              if (index < currentSpellingWords.length - 1) {
                                setFocusedIndex(index + 1);
                                inputRefs.current[index + 1]?.focus();
                              }
                            }}
                            onFocus={() => {
                              setFocusedIndex(index);
                              inputRefs.current[index]?.measureLayout(
                                scrollViewRef.current as any,
                                (_x, y) => {
                                  scrollViewRef.current?.scrollTo({ y: y - 120, animated: true });
                                },
                                () => { }
                              );
                            }}
                            onChangeText={(text) => {
                              const newAnswers = [...spellingAnswers];
                              newAnswers[index] = text;
                              setSpellingAnswers(newAnswers);
                            }}
                          />
                          </View>
                          {spellingAnswers[index].trim().length > 0 && !isNext && (
                            <Ionicons name="checkmark-circle" size={20} color="#196450" />
                          )}
                        </View>
                      );
                    })}
                  </View>

                </View>
              </View>
            </View>

            {/* Tip banner */}
            <View style={styles.tipBanner}>
              <MaterialCommunityIcons name="star-four-points-outline" size={16} color="#196450" />
              <Text style={styles.tipText}>
                Spell each word without visual aids. At least 3 of 5 words are required to proceed.
              </Text>
            </View>

            {/* Submit CTA — matches tests/dysgraphia CTA */}
            <View style={styles.cardShadow}>
              <TouchableOpacity
                style={[styles.ctaButton, isProcessing && styles.ctaButtonDisabled]}
                onPress={handleSubmit}
                activeOpacity={0.85}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <Text style={styles.ctaButtonText}>Analysing...</Text>
                ) : (
                  <>
                    <MaterialCommunityIcons name="magnify-scan" size={20} color="#FFFFFF" />
                    <Text style={styles.ctaButtonText}>Submit Full Test</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Cancel — ghost */}
            <TouchableOpacity onPress={() => router.back()} style={styles.cancelBtn} activeOpacity={0.7}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // ── Nav header ────────────────────────────────────────────────
  navBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  navBackBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    color: '#111',
    letterSpacing: -0.2,
  },
  navSpacer: {
    width: 44,
  },

  // ── Section heading ───────────────────────────────────────────
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#333',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },

  // ── Info banner ───────────────────────────────────────────────
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9F6',
    borderWidth: 1,
    borderColor: '#C8E6C9',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 10,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#196450',
    lineHeight: 18,
  },

  // ── Tab switcher ──────────────────────────────────────────────
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F0F0F0',
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 11,
    gap: 6,
  },
  tabActive: {
    backgroundColor: '#196450',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#888',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },

  // ── Card shell ────────────────────────────────────────────────
  cardShadow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 12,
  },
  cardInner: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },

  // ── Card header ───────────────────────────────────────────────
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
    backgroundColor: '#E8F5E9',
    borderWidth: 2,
    borderColor: '#C8E6C9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderIconSpelling: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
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
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 4,
  },
  doneBadgeText: {
    color: '#196450',
    fontSize: 11,
    fontWeight: '700',
  },

  // ── Passage ───────────────────────────────────────────────────
  passageContainer: {
    padding: 20,
    paddingBottom: 4,
  },
  passageLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  passageBox: {
    backgroundColor: '#F8FFF9',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#C8E6C9',
    padding: 20,
  },
  passageText: {
    fontSize: 18,
    fontWeight: '500',
    color: '#1A1A1A',
    lineHeight: 30,
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // ── Record button ─────────────────────────────────────────────
  recordSection: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 12,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2E7D32',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  recordButtonActive: {
    backgroundColor: '#C62828',
    shadowColor: '#C62828',
  },
  recordButtonProcessing: {
    backgroundColor: '#888',
    shadowColor: '#888',
  },
  recordLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#C62828',
  },
  recordingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C62828',
    letterSpacing: 1,
  },

  // ── Spelling ──────────────────────────────────────────────────
  spellingInstruction: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FAFAFA',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F3F3',
  },
  spellingInstructionText: {
    flex: 1,
    fontSize: 13,
    color: '#777',
    fontWeight: '500',
    lineHeight: 18,
  },
  spellingList: {
    padding: 20,
    gap: 20,
  },
  spellingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  spellingInputWrapper: {
    flex: 1,
    gap: 10,
  },
  spellingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  spellingWordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9F6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C8E6C9',
    gap: 6,
  },
  spellingWordLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  spellingWordTarget: {
    fontSize: 14,
    color: '#196450',
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  stepBullet: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F0F9F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBulletText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#196450',
  },
  spellingInput: {
    backgroundColor: '#F7F7F7',
    borderWidth: 1.5,
    borderColor: '#E8E8E8',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  spellingRowNext: {
    opacity: 0.35,
  },
  spellingInputDim: {
    backgroundColor: '#F7F7F7',
    borderColor: '#EBEBEB',
    color: '#AAAAAA',
  },
  stepBulletDim: {
    backgroundColor: '#F0F0F0',
  },
  stepBulletTextDim: {
    color: '#BBBBBB',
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
    opacity: 0.6,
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