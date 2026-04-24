import { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';
import { EXERCISES } from '../../constants/exercises';
import { useAppStore } from '../../store/useAppStore';
import { saveExerciseCompletion } from '../../services/firebase/firestore';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function ExercisesScreen() {
  const { user, recentTests, exerciseLogs, addExerciseLog } = useAppStore();
  const insets = useSafeAreaInsets();
  const [selectedDisorder, setSelectedDisorder] = useState<string>('all');
  const [isSavingId, setIsSavingId] = useState<string | null>(null);

  const primaryNeed = useMemo(() => {
    if (recentTests.length === 0) return 'all';
    const highRisk = recentTests.find(t => t.riskLevel === 'High');
    if (highRisk) return highRisk.disorder;
    const medRisk = recentTests.find(t => t.riskLevel === 'Medium');
    if (medRisk) return medRisk.disorder;
    return recentTests[0].disorder;
  }, [recentTests]);

  useState(() => {
    setSelectedDisorder(primaryNeed);
  });

  const filteredExercises = useMemo(() => {
    if (selectedDisorder === 'all') return EXERCISES;
    return EXERCISES.filter(e => e.disorder === selectedDisorder);
  }, [selectedDisorder]);

  const todayStr = new Date().toDateString();

  const handleComplete = async (exerciseId: string, disorder: string) => {
    if (!user) {
      Alert.alert('Error', 'Must be logged in to save progress');
      return;
    }
    const alreadyDoneToday = exerciseLogs.some(
      l => l.exerciseId === exerciseId && new Date(l.completedAt).toDateString() === todayStr
    );
    if (alreadyDoneToday) {
      Alert.alert('Already done!', 'You have already completed this exercise today.');
      return;
    }
    setIsSavingId(exerciseId);
    try {
      await saveExerciseCompletion(user.uid, exerciseId, disorder);
      addExerciseLog({
        exerciseId,
        disorder: disorder as any,
        completedAt: new Date().toISOString()
      });
      Alert.alert('Great job! 🎉', 'Activity recorded for today.');
    } catch (error: any) {
      Alert.alert('Error', 'Could not save activity: ' + error.message);
    } finally {
      setIsSavingId(null);
    }
  };

  const categories = [
    { id: 'all', label: 'All Activities' },
    { id: 'dysgraphia', label: 'Handwriting' },
    { id: 'dyslexia', label: 'Reading' },
    { id: 'adhd', label: 'Focus' },
    { id: 'asd', label: 'Social' },
  ];

  const disorderMeta: Record<string, { bgTint: string; borderTint: string; iconColor: string; icon: string }> = {
    dyslexia:   { bgTint: '#E8F5E9', borderTint: '#C8E6C9', iconColor: '#2E7D32', icon: 'book-open-variant' },
    dysgraphia: { bgTint: '#FFF3E0', borderTint: '#FFE0B2', iconColor: '#EF6C00', icon: 'lead-pencil' },
    adhd:       { bgTint: '#F3E5F5', borderTint: '#E1BEE7', iconColor: '#7B1FA2', icon: 'lightning-bolt' },
    asd:        { bgTint: '#E3F2FD', borderTint: '#BBDEFB', iconColor: '#1565C0', icon: 'puzzle-outline' },
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Nav header — matches dyslexia pattern */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <View style={styles.navSpacer} />
          <Text style={styles.navTitle}>My Plans</Text>
          <View style={styles.navSpacer} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 120 }}
        showsVerticalScrollIndicator={true}
        style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      >
        {/* Section heading — matches tests.tsx */}
        <View style={{ marginTop: 16, marginBottom: 16 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#333', letterSpacing: -0.5, marginBottom: 4 }}>
            Recommended Plans
          </Text>
          <Text style={{ fontSize: 13, color: '#666', fontWeight: '500' }}>
            Based on your screening goals
          </Text>
        </View>

        {/* Filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 20 }}
          contentContainerStyle={{ paddingRight: 8 }}
        >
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
        </ScrollView>

        {/* Primary-need banner — dashboard-style */}
        {selectedDisorder === primaryNeed && selectedDisorder !== 'all' && (
          <View style={styles.recommendBanner}>
            <MaterialCommunityIcons name="lightbulb-outline" size={20} color="#196450" />
            <Text style={styles.recommendBannerText}>
              These exercises are highly recommended based on your recent screening results.
            </Text>
          </View>
        )}

        {/* Exercise cards */}
        {filteredExercises.map((exercise) => {
          const isCompletedToday = exerciseLogs.some(
            l => l.exerciseId === exercise.id && new Date(l.completedAt).toDateString() === todayStr
          );
          const meta = disorderMeta[exercise.disorder] ?? { gradient: ['#90A4AE', '#37474F'] as [string,string], icon: 'brain' };

          return (
            <View key={exercise.id} style={{ marginBottom: 24 }}>
              {/* Shadow wrapper — same pattern as tests.tsx cardShadow */}
              <View style={styles.cardShadow}>
                <View style={styles.cardInner}>

                  {/* Header — clean white, dashboard style */}
                  <View style={styles.cardHeader}>
                    <View style={[styles.cardHeaderIcon, { backgroundColor: meta.bgTint, borderColor: meta.borderTint }]}>
                      <MaterialCommunityIcons name={meta.icon as any} size={22} color={meta.iconColor} />
                    </View>
                    <View style={styles.cardHeaderText}>
                      <Text style={styles.cardBandTitle}>{exercise.title}</Text>
                      <Text style={styles.cardBandSub}>{exercise.duration} · {exercise.disorder.charAt(0).toUpperCase() + exercise.disorder.slice(1)}</Text>
                    </View>
                    {isCompletedToday && (
                      <View style={styles.doneBadge}>
                        <Ionicons name="checkmark-circle" size={14} color="#196450" />
                        <Text style={styles.doneBadgeText}>Done</Text>
                      </View>
                    )}
                  </View>

                  {/* Description */}
                  <View style={styles.cardBody}>
                    <Text style={styles.cardDescription}>{exercise.description}</Text>
                  </View>

                  {/* Steps — dashboard list style */}
                  <View style={styles.stepsContainer}>
                    <Text style={styles.stepsHeading}>How to play:</Text>
                    {exercise.steps.map((step, i) => (
                      <View key={i} style={styles.stepRow}>
                        <View style={styles.stepBullet}>
                          <Text style={styles.stepBulletText}>{i + 1}</Text>
                        </View>
                        <Text style={styles.stepText}>{step}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Tip banner — dashboard giftBanner style */}
                  <View style={styles.tipBanner}>
                    <MaterialCommunityIcons name="star-four-points-outline" size={16} color="#196450" />
                    <Text style={styles.tipText}>{exercise.tip}</Text>
                  </View>

                  {/* CTA button — matches tests.tsx button style */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={isCompletedToday || isSavingId === exercise.id}
                    onPress={() => handleComplete(exercise.id, exercise.disorder)}
                    style={[styles.ctaButton, isCompletedToday && styles.ctaButtonDone]}
                  >
                    <Text style={[styles.ctaButtonText, isCompletedToday && styles.ctaButtonTextDone]}>
                      {isSavingId === exercise.id
                        ? 'Saving...'
                        : isCompletedToday
                        ? 'Completed 🌟'
                        : 'Mark as Complete'}
                    </Text>
                  </TouchableOpacity>

                </View>
              </View>
            </View>
          );
        })}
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

  // ── Filter chips ──────────────────────────────────────────────
  chip: {
    marginRight: 10,
    paddingHorizontal: 18,
    paddingVertical: 9,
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

  // ── Recommend banner (dashboard-style) ───────────────────────
  recommendBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9F6',
    borderWidth: 1,
    borderColor: '#C8E6C9',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 10,
  },
  recommendBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#196450',
    lineHeight: 18,
  },

  // ── Card shell (tests.tsx pattern) ───────────────────────────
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

  // ── Card header (clean white, dashboard style) ───────────────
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
  cardHeaderText: {
    flex: 1,
    marginLeft: 14,
  },
  cardBandTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    letterSpacing: -0.2,
  },
  cardBandSub: {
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

  // ── Card body ─────────────────────────────────────────────────
  cardBody: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4,
  },
  cardDescription: {
    fontSize: 13,
    color: '#555',
    fontWeight: '500',
    lineHeight: 20,
  },

  // ── Steps (dashboard listItem style) ─────────────────────────
  stepsContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  stepsHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 12,
  },
  stepBullet: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F0F9F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepBulletText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#196450',
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    color: '#444',
    fontWeight: '500',
    lineHeight: 20,
  },

  // ── Tip banner (dashboard giftBanner style) ───────────────────
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9F6',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#196450',
    lineHeight: 18,
  },

  // ── CTA button (tests.tsx button style) ──────────────────────
  ctaButton: {
    backgroundColor: '#196450',
    width: '100%',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaButtonDone: {
    backgroundColor: '#E8F5E9',
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  ctaButtonTextDone: {
    color: '#2E7D32',
  },
});