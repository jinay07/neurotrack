import { useState } from 'react';
import { Platform,  View, Text, ScrollView, TouchableOpacity, StyleSheet, Image, Modal  } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../store/useAppStore';
import { ExerciseLog, TestResult } from '../types';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';

export default function ProgressScreen() {
  const { recentTests, exerciseLogs, profile, selectedInsightsDate } = useAppStore();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const [selectedDisorder, setSelectedDisorder] = useState<string>('all');
  const [selectedHistoryType, setSelectedHistoryType] = useState<'tests' | 'exercises'>('tests');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const isStandaloneProgressPage = pathname === '/progress-details';
  const activeInsightsDate = selectedInsightsDate ?? new Date();
  const navTitle = pathname === '/streaks' ? 'My Streaks' : 'My Progress';

  const getTotalDays = () => {
    if (!profile?.createdAt) return 1;
    const created = new Date(profile.createdAt);
    const createdDay = new Date(created.getFullYear(), created.getMonth(), created.getDate());
    const today = new Date();
    const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffTime = todayDay.getTime() - createdDay.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(1, diffDays + 1);
  };

  const getDayProgress = (count: number, totalDays: number) => {
    if (totalDays === 0) return 0;
    return Math.round((count / totalDays) * 100);
  };

  const filteredTests = selectedDisorder === 'all'
    ? recentTests
    : recentTests.filter(t => t.disorder === selectedDisorder);

  const filteredExercises = selectedDisorder === 'all'
    ? exerciseLogs
    : exerciseLogs.filter((e: ExerciseLog) => e.disorder === selectedDisorder);


  const categories = [
    { id: 'all',        label: 'All History' },
    { id: 'dyslexia',   label: 'Reading' },
    { id: 'dysgraphia', label: 'Handwriting' },
    { id: 'asd',        label: 'Social' },
    { id: 'adhd',       label: 'Focus' },
  ];

  const disorderMeta: Record<string, { icon: string; bgTint: string; borderTint: string; iconColor: string; emoji: string }> = {
    dyslexia:   { icon: 'book-open-variant', bgTint: '#E8F5E9', borderTint: '#C8E6C9', iconColor: '#2E7D32',  emoji: '📖' },
    dysgraphia: { icon: 'lead-pencil',       bgTint: '#FFF3E0', borderTint: '#FFE0B2', iconColor: '#EF6C00',  emoji: '✏️' },
    adhd:       { icon: 'lightning-bolt',    bgTint: '#F3E5F5', borderTint: '#E1BEE7', iconColor: '#7B1FA2',  emoji: '⚡' },
    asd:        { icon: 'puzzle-outline',    bgTint: '#E3F2FD', borderTint: '#BBDEFB', iconColor: '#1565C0',  emoji: '🧩' },
  };

  const getMetricSummary = (test: TestResult) => {
    switch (test.disorder) {
      case 'dysgraphia': 
        const prob = (test as any).rawProbability 
          ? (test as any).rawProbability.match(/([\d.]+%)/)?.[1] || `${100 - test.score}%`
          : `${100 - test.score}%`;
        return `Dysgraphia Probability: ${prob}`;

      case 'asd':        return `Survey Score: ${test.score}/60`;
      case 'adhd':       return `Reaction: ${test.avgReactionTime}ms · Memory: ${test.memoryAccuracy}%`;
      default:           return '';
    }
  };

  const getRiskColors = (riskLevel?: string) => {
    if (riskLevel === 'High')   return { bg: '#FFEBEE', text: '#C62828' };
    if (riskLevel === 'Medium') return { bg: '#FFF3E0', text: '#EF6C00' };
    return { bg: '#E8F5E9', text: '#2E7D32' };
  };

  const calculateProgress = (disorder: string) => {
    const eCount = exerciseLogs.filter((e: ExerciseLog) => e.disorder === disorder).length;
    return {
      exercises: Math.min(100, eCount * 25),
      total: Math.min(100, eCount * 25)
    };
  };

  const getProgressColor = (value: number) => {
    if (value > 100) return '#C62828'; // Red
    if (value > 60) return '#2E7D32';  // Green
    return '#FFD600'; // Yellow
  };

  const getSelectedDateLogs = () => {
    const selectedDay = activeInsightsDate.toDateString();
    return exerciseLogs.filter((log: ExerciseLog) => new Date(log.completedAt).toDateString() === selectedDay);
  };

  const calculateDailyOverallProgress = () => {
    const selectedDayLogs = getSelectedDateLogs();
    if (selectedDayLogs.length === 0) return 0;
    return Math.min(100, selectedDayLogs.length * 10);
  };

  const getDailyCategoryProgress = (disorder: 'adhd' | 'dyslexia' | 'dysgraphia' | 'asd') => {
    const selectedDayLogs = getSelectedDateLogs();
    const count = selectedDayLogs.filter((log: ExerciseLog) => log.disorder === disorder).length;
    return Math.min(100, count * 25);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Nav header — matches dyslexia pattern */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          {isStandaloneProgressPage ? (
            <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
            </TouchableOpacity>
          ) : (
            <View style={styles.navSpacer} />
          )}
          <Text style={styles.navTitle}>{navTitle}</Text>
          <View style={styles.navSpacer} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 120 }}
        showsVerticalScrollIndicator={true}
        style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      >
        {/* Section heading */}
        <View style={{ marginTop: 16, marginBottom: 16 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#333', letterSpacing: -0.5, marginBottom: 4 }}>
            Tracking Analytics
          </Text>
          <Text style={{ fontSize: 13, color: '#666', fontWeight: '500' }}>
            Based on your test history & improvements
          </Text>
        </View>

        {/* Filter chips */}
        <View style={styles.categoriesWrap}>
          {categories.map((cat) => {
            const active = selectedDisorder === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                activeOpacity={0.7}
                onPress={() => setSelectedDisorder(cat.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ marginBottom: 24 }}>
          <View style={styles.cardShadow}>
            <View style={[styles.cardInner, { padding: 20 }]}>
              <Text style={[styles.historyHeading, { marginTop: 0, marginBottom: 12 }]}>
                Daily Progress for {activeInsightsDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
              </Text>

              <View style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={styles.progressLabel}>Overall Daily Progress</Text>
                  <Text style={[styles.progressLabel, { color: getProgressColor(calculateDailyOverallProgress()), fontWeight: '700' }]}>
                    {calculateDailyOverallProgress()}%
                  </Text>
                </View>
                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${calculateDailyOverallProgress()}%`,
                        backgroundColor: getProgressColor(calculateDailyOverallProgress()),
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.progressGrid}>
                <View style={styles.progressCol}>
                  <Text style={styles.progressLabel}>Reading: {getDailyCategoryProgress('dyslexia')}%</Text>
                  <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getDailyCategoryProgress('dyslexia')}%`, backgroundColor: getProgressColor(getDailyCategoryProgress('dyslexia')) }]} /></View>
                </View>
                <View style={styles.progressCol}>
                  <Text style={styles.progressLabel}>Handwriting: {getDailyCategoryProgress('dysgraphia')}%</Text>
                  <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getDailyCategoryProgress('dysgraphia')}%`, backgroundColor: getProgressColor(getDailyCategoryProgress('dysgraphia')) }]} /></View>
                </View>
                <View style={styles.progressCol}>
                  <Text style={styles.progressLabel}>Social: {getDailyCategoryProgress('asd')}%</Text>
                  <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getDailyCategoryProgress('asd')}%`, backgroundColor: getProgressColor(getDailyCategoryProgress('asd')) }]} /></View>
                </View>
                <View style={styles.progressCol}>
                  <Text style={styles.progressLabel}>Focus: {getDailyCategoryProgress('adhd')}%</Text>
                  <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getDailyCategoryProgress('adhd')}%`, backgroundColor: getProgressColor(getDailyCategoryProgress('adhd')) }]} /></View>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={{ marginBottom: 24 }}>
          <View style={styles.cardShadow}>
            <View style={[styles.cardInner, { padding: 20 }]}>
              <Text style={[styles.historyHeading, { marginTop: 0, marginBottom: 12 }]}>Universal Progress</Text>

              <Text style={styles.subHeading}>Overall Engagement ({getTotalDays()} days tracking)</Text>
              <View style={styles.progressGrid}>
                <View style={styles.progressCol}>
                  <Text style={styles.progressLabel}>Reading: {getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'dyslexia').length, getTotalDays())}%</Text>
                  <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'dyslexia').length, getTotalDays())}%`, backgroundColor: getProgressColor(getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'dyslexia').length, getTotalDays())) }]} /></View>
                </View>
                <View style={styles.progressCol}>
                  <Text style={styles.progressLabel}>Handwriting: {getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'dysgraphia').length, getTotalDays())}%</Text>
                  <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'dysgraphia').length, getTotalDays())}%`, backgroundColor: getProgressColor(getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'dysgraphia').length, getTotalDays())) }]} /></View>
                </View>
                <View style={styles.progressCol}>
                  <Text style={styles.progressLabel}>Social: {getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'asd').length, getTotalDays())}%</Text>
                  <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'asd').length, getTotalDays())}%`, backgroundColor: getProgressColor(getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'asd').length, getTotalDays())) }]} /></View>
                </View>
                <View style={styles.progressCol}>
                  <Text style={styles.progressLabel}>Focus: {getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'adhd').length, getTotalDays())}%</Text>
                  <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'adhd').length, getTotalDays())}%`, backgroundColor: getProgressColor(getDayProgress(exerciseLogs.filter((e: ExerciseLog) => e.disorder === 'adhd').length, getTotalDays())) }]} /></View>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Timeline of both tests and exercises */}
        <Text style={styles.historyHeading}>Detailed History</Text>

        <View style={styles.historyToggleWrap}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setSelectedHistoryType('tests')}
            style={[styles.historyToggleButton, selectedHistoryType === 'tests' && styles.historyToggleButtonActive]}
          >
            <Text style={[styles.historyToggleButtonText, selectedHistoryType === 'tests' && styles.historyToggleButtonTextActive]}>Tests</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setSelectedHistoryType('exercises')}
            style={[styles.historyToggleButton, selectedHistoryType === 'exercises' && styles.historyToggleButtonActive]}
          >
            <Text style={[styles.historyToggleButtonText, selectedHistoryType === 'exercises' && styles.historyToggleButtonTextActive]}>Exercises</Text>
          </TouchableOpacity>
        </View>

        {selectedHistoryType === 'tests' && filteredTests.length === 0 ? (
          <View style={styles.cardShadow}>
            <View style={[styles.cardInner, styles.emptyState]}>
              <View style={styles.emptyIconGroup}>
                <View style={[styles.emptyIcon, { backgroundColor: '#FCE4EC', transform: [{ rotate: '-8deg' }, { translateX: 10 }] }]}>
                  <MaterialCommunityIcons name="puzzle-outline" size={26} color="#C2185B" />
                </View>
                <View style={[styles.emptyIcon, { backgroundColor: '#FFF3E0', transform: [{ scale: 1.1 }] }]}>
                  <MaterialCommunityIcons name="brain" size={30} color="#EF6C00" />
                </View>
                <View style={[styles.emptyIcon, { backgroundColor: '#E3F2FD', transform: [{ rotate: '8deg' }, { translateX: -10 }] }]}>
                  <MaterialCommunityIcons name="book-open-variant" size={26} color="#1565C0" />
                </View>
              </View>
              <Text style={styles.emptyTitle}>No History Yet</Text>
              <Text style={styles.emptySubtitle}>
                Take a screening test to start tracking test progress here.
              </Text>
            </View>
          </View>
        ) : selectedHistoryType === 'exercises' && filteredExercises.length === 0 ? (
          <View style={styles.cardShadow}>
            <View style={[styles.cardInner, styles.emptyState]}>
              <View style={styles.emptyIconGroup}>
                <View style={[styles.emptyIcon, { backgroundColor: '#FCE4EC', transform: [{ rotate: '-8deg' }, { translateX: 10 }] }]}>
                  <MaterialCommunityIcons name="puzzle-outline" size={26} color="#C2185B" />
                </View>
                <View style={[styles.emptyIcon, { backgroundColor: '#FFF3E0', transform: [{ scale: 1.1 }] }]}>
                  <MaterialCommunityIcons name="brain" size={30} color="#EF6C00" />
                </View>
                <View style={[styles.emptyIcon, { backgroundColor: '#E3F2FD', transform: [{ rotate: '8deg' }, { translateX: -10 }] }]}>
                  <MaterialCommunityIcons name="book-open-variant" size={26} color="#1565C0" />
                </View>
              </View>
              <Text style={styles.emptyTitle}>No History Yet</Text>
              <Text style={styles.emptySubtitle}>
                Complete exercises to start tracking exercise progress here.
              </Text>
            </View>
          </View>
        ) : selectedHistoryType === 'tests' ? (
          filteredTests
            .map((test: TestResult, index: number) => {
              const meta = disorderMeta[test.disorder];
              const risk = getRiskColors((test as any).riskLevel);
              const childName = profile?.children?.find(c => c.id === test.childId)?.name || profile?.childName || 'Child';
              return (
                <View key={`test-${index}`} style={{ marginBottom: 16 }}>
                  <View style={styles.cardShadow}>
                    <View style={styles.cardInner}>
                      <View style={styles.cardHeader}>
                        <View style={[styles.cardHeaderIcon, { backgroundColor: meta?.bgTint ?? '#F5F5F5', borderColor: meta?.borderTint ?? '#EEE' }]}>
                          <MaterialCommunityIcons name={(meta?.icon ?? 'brain') as any} size={22} color={meta?.iconColor ?? '#555'} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 14 }}>
                          <Text style={styles.cardHeaderTitle}>{childName}'s {test.disorder.charAt(0).toUpperCase() + test.disorder.slice(1)} Test</Text>
                          <Text style={styles.cardHeaderSub}>
                            {new Date(test.date).toLocaleDateString([], {
                              weekday: 'short', month: 'short', day: 'numeric',
                              hour: '2-digit', minute: '2-digit',
                            })}
                          </Text>
                        </View>
                        <View style={[styles.riskBadge, { backgroundColor: risk.bg }]}>
                          <Text style={[styles.riskText, { color: risk.text }]}>{test.riskLevel} Risk</Text>
                        </View>
                      </View>
                      <View style={styles.metricsRow}>
                        <Ionicons name="stats-chart-outline" size={14} color="#196450" />
                        <Text style={styles.metricsText}>{getMetricSummary(test)}</Text>
                      </View>
                      {test.aiExplanation && (
                        <View style={styles.aiBox}>
                          <MaterialCommunityIcons name="robot-outline" size={14} color="#196450" />
                          <Text style={styles.aiText} numberOfLines={2}>{test.aiExplanation}</Text>
                        </View>
                      )}
                      {test.disorder === 'dysgraphia' && (test as any).imageUrl && (
                        <View style={{ marginTop: 0, marginBottom: 16, alignItems: 'center', width: '100%' }}>
                          <TouchableOpacity 
                            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F9F6', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, alignSelf: 'center' }}
                            onPress={() => setSelectedImage((test as any).imageUrl)}
                          >
                            <Ionicons name="image-outline" size={18} color="#196450" />
                            <Text style={{ marginLeft: 8, fontSize: 13, fontWeight: '700', color: '#196450' }}>View Handwriting Sample</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              );
            })
        ) : (
          filteredExercises
            .map((exercise: ExerciseLog, index: number) => {
              const meta = disorderMeta[exercise.disorder];
              const childName = profile?.children?.find(c => c.id === exercise.childId)?.name || profile?.childName || 'Child';
              return (
                <View key={`exercise-${index}`} style={{ marginBottom: 16 }}>
                  <View style={styles.cardShadow}>
                    <View style={[styles.cardInner, { padding: 16, flexDirection: 'row', alignItems: 'center' }]}>
                      <View style={[styles.cardHeaderIcon, { width: 44, height: 44, borderRadius: 22, backgroundColor: meta?.bgTint ?? '#F5F5F5', borderColor: meta?.borderTint ?? '#EEE' }]}>
                        <Ionicons name="checkmark-circle" size={20} color={meta?.iconColor ?? '#555'} />
                      </View>
                      <View style={{ flex: 1, marginLeft: 14 }}>
                        <Text style={[styles.cardHeaderTitle, { fontSize: 15 }]}>{childName}'s {exercise.disorder.charAt(0).toUpperCase() + exercise.disorder.slice(1)} Exercise</Text>
                        <Text style={styles.cardHeaderSub}>
                          {new Date(exercise.completedAt).toLocaleDateString([], {
                            weekday: 'short', month: 'short', day: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              );
            })
        )}
      </ScrollView>

      {/* Full Screen Image Modal */}
      <Modal visible={!!selectedImage} transparent={true} animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' }}>
          <TouchableOpacity 
            style={{ position: 'absolute', top: insets.top + 20, right: 20, zIndex: 10, padding: 10, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20 }}
            onPress={() => setSelectedImage(null)}
          >
            <Ionicons name="close" size={28} color="#FFF" />
          </TouchableOpacity>
          {selectedImage && (
            <Image 
              source={{ uri: selectedImage }} 
              style={{ width: '90%', height: '70%', resizeMode: 'contain' }} 
            />
          )}
        </View>
      </Modal>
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
  navBackBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Filter chips ──────────────────────────────────────────────
  categoriesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 50,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  chipActive: {
    backgroundColor: '#196450',
    borderColor: '#196450',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  historyToggleWrap: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  historyToggleButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyToggleButtonActive: {
    backgroundColor: '#196450',
    borderColor: '#196450',
  },
  historyToggleButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#666',
  },
  historyToggleButtonTextActive: {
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
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    letterSpacing: -0.2,
    textTransform: 'capitalize',
  },
  cardHeaderSub: {
    fontSize: 12,
    color: '#888',
    fontWeight: '500',
    marginTop: 3,
  },

  // ── Risk badge ────────────────────────────────────────────────
  riskBadge: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  riskText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // ── Metrics row ───────────────────────────────────────────────
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 4,
  },
  metricsText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#444',
  },

  // ── AI explanation box ────────────────────────────────────────
  aiBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F0F9F6',
    margin: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
  },
  aiText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: '#196450',
    lineHeight: 18,
  },

  // ── Chart empty state ─────────────────────────────────────────
  chartEmpty: {
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  chartEmptyText: {
    fontSize: 13,
    color: '#AAA',
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },

  // ── History heading ───────────────────────────────────────────
  historyHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 16,
    marginTop: 4,
  },
  subHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dividerFull: {
    height: 1,
    backgroundColor: '#F0F3F5',
    marginVertical: 12,
  },
  progressGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  progressCol: {
    width: '48%',
    marginBottom: 12,
  },
  progressLabel: {
    fontSize: 12,
    color: '#777',
    fontWeight: '500',
    marginBottom: 6,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: '#F0F0F0',
    borderRadius: 3,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },

  // ── Empty state ───────────────────────────────────────────────
  emptyState: {
    padding: 32,
    alignItems: 'center',
  },
  emptyIconGroup: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 24,
    height: 72,
  },
  emptyIcon: {
    width: 56,
    height: 64,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111',
    marginBottom: 10,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});
