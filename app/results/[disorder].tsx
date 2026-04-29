import { useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { RiskMeter } from '../../components/ui/RiskMeter';
import { explainResult } from '../../services/gemini';
import { saveTestResult } from '../../services/firebase/firestore';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const DISORDER_META: Record<string, { label: string }> = {
  dyslexia: { label: 'Dyslexia' },
  dysgraphia: { label: 'Dysgraphia' },
  adhd: { label: 'ADHD' },
  asd: { label: 'ASD' },
};

export default function ResultScreen() {
  const { disorder } = useLocalSearchParams<{ disorder: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, latestResult, addTestResult } = useAppStore();

  const [aiExplanation, setAiExplanation] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const meta = DISORDER_META[disorder ?? ''] ?? DISORDER_META['dyslexia'];

  useEffect(() => {
    const normalizedDisorder = (disorder ?? '').toString().trim().toLowerCase();
    const resultDisorder = (latestResult?.disorder ?? '').toString().trim().toLowerCase();

    if (!latestResult || resultDisorder !== normalizedDisorder) {
      const timer = setTimeout(() => {
        if (!latestResult) router.replace('/(tabs)/dashboard');
      }, 800);
      return () => clearTimeout(timer);
    }

    const fetchExplanation = async () => {
      try {
        const explanation = await explainResult(
          latestResult.disorder,
          latestResult.riskLevel,
          latestResult
        );
        setAiExplanation(explanation);
      } catch (error) {
        setAiExplanation('We encountered an error generating the detailed explanation, but your test results are safely recorded above.');
      } finally {
        setIsGenerating(false);
      }
    };

    fetchExplanation();
  }, [disorder, latestResult]);

  const handleSaveAndContinue = async () => {
    if (!user || !latestResult) return;
    setIsSaving(true);
    try {
      const finalResult = { ...latestResult, aiExplanation };
      await saveTestResult(user.uid, finalResult);
      addTestResult(finalResult);
      router.replace('/(tabs)/exercises');
    } catch (error) {
      console.error('Error saving result:', error);
    } finally {
      setIsSaving(false);
    }
  };

  if (!latestResult) return null;

  const getMetricCards = () => {
    switch (latestResult.disorder) {
      case 'dysgraphia':
        return [
          { label: 'Letter Size', value: `${latestResult.letterConsistency ?? 0}%` },
          { label: 'Word Spacing', value: `${latestResult.wordSpacing ?? 0}%` },
          { label: 'Line Alignment', value: `${latestResult.lineAlignment ?? 0}%` },
        ];
      case 'dyslexia':
        return [
          { label: 'Reading Acc', value: `${latestResult.readingAccuracy ?? 0}%` },
          { label: 'Spelling', value: `${latestResult.spellingScore ?? 0}%` },
          { label: 'Words Skipped', value: `${latestResult.wordsSkipped ?? 0}` },
        ];
      case 'asd': {
        const asdResult = latestResult as any;
        const answers = asdResult.answers || [];

        // Eye contact is question index 0
        let eyeContactLabel = 'N/A';
        if (answers.length > 0) {
          const ecScore = answers[0];
          eyeContactLabel = ecScore === 0 ? 'Typical' : ecScore === 1 ? 'Fair' : ecScore === 3 ? 'Low' : 'Atypical';
        }

        // Social interaction tracking (merging Q7, Q11, Q12 which are indices 6, 10, 11)
        let socialLabel = 'N/A';
        if (answers.length >= 12) {
          const socScore = answers[6] + answers[10] + answers[11];
          socialLabel = socScore <= 3 ? 'Typical' : socScore <= 9 ? 'Monitor' : 'Support';
        }

        return [
          { label: 'Survey Score', value: `${latestResult.score ?? 0}/60` },
          { label: 'Eye Contact', value: eyeContactLabel },
          { label: 'Social Focus', value: socialLabel },
        ];
      }
      case 'adhd':
        return [
          { label: 'Avg React', value: `${(latestResult as any).avgReactionTime || 0}ms` },
          { label: 'Memory Acc', value: `${(latestResult as any).memoryAccuracy || 0}%` },
          { label: 'Missed Taps', value: `${(latestResult as any).missedTaps || 0}` },
        ];
      default:
        return [];
    }
  };

  const getInsightsList = () => {
    switch (latestResult.disorder) {
      case 'dysgraphia': return latestResult.issues || [];
      case 'dyslexia': return latestResult.errorAnalysis || [];
      case 'asd': return latestResult.behavioralSummary || [];
      case 'adhd': return latestResult.focusInsights || [];
      default: return [];
    }
  };

  const riskColors: Record<string, { light: string; text: string; solid: string }> = {
    High: { light: '#FEF2F2', text: '#DC2626', solid: '#EF4444' }, // Red
    Medium: { light: '#FFFBEB', text: '#D97706', solid: '#F59E0B' }, // Amber
    Low: { light: '#F0FDF4', text: '#16A34A', solid: '#22C55E' },    // Green
  };

  const riskStyle = riskColors[latestResult.riskLevel] ?? riskColors['Low'];
  const metrics = getMetricCards();
  const insights = getInsightsList();

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
          <Ionicons name="chevron-back" size={28} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerTitles}>
          <Text style={styles.headerSubtitle}>Test Completed</Text>
          <Text style={styles.headerTitle}>{meta.label} Results</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Risk Level Card */}
        <Animated.View entering={FadeInDown.duration(500).delay(100)} style={styles.card}>
          <View style={styles.riskBadgeContainer}>
            <View style={[styles.riskBadge, { backgroundColor: riskStyle.light }]}>
              <Text style={[styles.riskBadgeText, { color: riskStyle.solid }]}>RISK LEVEL: {latestResult.riskLevel.toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.meterContainer}>
            <RiskMeter score={latestResult.score} riskLevel={latestResult.riskLevel} size={width * 0.65} />
          </View>

          <View style={styles.metricsRow}>
            {metrics.map((m, i) => (
              <View key={i} style={styles.metricItem}>
                <Text style={styles.metricValue}>{m.value}</Text>
                <Text style={styles.metricLabel}>{m.label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* Parent Insight Card */}
        <Animated.View entering={FadeInDown.duration(500).delay(200)} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>🤖</Text>
            <Text style={styles.cardTitle}>Parent Insight</Text>
          </View>
          <View style={styles.insightBox}>
            {isGenerating ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color="#196450" size="small" />
                <Text style={styles.loadingText}>Analyzing evaluation data...</Text>
              </View>
            ) : (
              <Text style={styles.bodyText}>{aiExplanation}</Text>
            )}
          </View>
        </Animated.View>

        {/* Specific Observations Card */}
        <Animated.View entering={FadeInDown.duration(500).delay(300)} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Specific Observations</Text>
          </View>
          <View style={styles.observationsContainer}>
            {insights.length > 0 ? (
              insights.map((insight: string, i: number) => (
                <View key={i} style={styles.observationRow}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.bodyText}>{insight}</Text>
                </View>
              ))
            ) : (
              <View style={styles.observationRow}>
                <View style={styles.bulletDot} />
                <Text style={styles.bodyText}>All metrics appear within expected ranges.</Text>
              </View>
            )}
          </View>
        </Animated.View>

        {/* Transcription Details (Dyslexia only) */}
        {latestResult.disorder === 'dyslexia' && (latestResult as any).transcription && (
          <Animated.View entering={FadeInDown.duration(500).delay(350)} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Reading Transcript</Text>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 12, color: '#6B7280', fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Expected Text</Text>
              <View style={{ backgroundColor: '#F9FAFB', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#F3F4F6' }}>
                <Text style={{ fontSize: 15, color: '#4B5563', lineHeight: 24, fontStyle: 'italic' }}>"{(latestResult as any).expectedText}"</Text>
              </View>
            </View>

            <View>
              <Text style={{ fontSize: 12, color: '#6B7280', fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Speech-to-Text</Text>
              <View style={{ backgroundColor: '#F0F9F6', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#C8E6C9' }}>
                <Text style={{ fontSize: 15, color: '#196450', lineHeight: 24, fontWeight: '500' }}>"{(latestResult as any).transcription}"</Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* Buttons */}
        <Animated.View entering={FadeInUp.duration(500).delay(400)} style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.primaryBtn, isSaving && styles.btnDisabled]}
            activeOpacity={0.8}
            onPress={handleSaveAndContinue}
            disabled={isSaving || isGenerating}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Text style={styles.primaryBtnText}>Save &amp; See Exercises</Text>
                <Text style={{ fontSize: 16, marginLeft: 6 }}>👉</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            activeOpacity={0.7}
            onPress={() => router.back()}
            disabled={isSaving}
          >
            <Text style={styles.secondaryBtnText}>Retake Test</Text>
          </TouchableOpacity>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F4' },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 24,
    backgroundColor: '#FAF8F4',
  },
  backBtn: { width: 40, alignItems: 'flex-start', paddingTop: 2 },
  headerTitles: { alignItems: 'flex-start', flex: 1 },
  headerSubtitle: { fontSize: 15, color: '#4B5563', fontWeight: '500', marginBottom: 2 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 60 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  riskBadgeContainer: { flexDirection: 'row', marginBottom: 24 },
  riskBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  riskBadgeText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  meterContainer: { alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 10 },
  metricItem: { flex: 1, alignItems: 'center' },
  metricValue: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 4 },
  metricLabel: { fontSize: 12, color: '#6B7280', fontWeight: '600', textAlign: 'center' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  insightBox: { backgroundColor: '#FFFFFF' },
  bodyText: { fontSize: 14, color: '#374151', lineHeight: 22, fontWeight: '500' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  loadingText: { fontSize: 14, color: '#196450', fontWeight: '500' },
  observationsContainer: { gap: 12 },
  observationRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bulletDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#3B82F6', marginTop: 9 },
  actionsContainer: { marginTop: 8 },
  primaryBtn: {
    backgroundColor: '#196450',
    borderRadius: 20,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  btnDisabled: { opacity: 0.7 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  secondaryBtn: { paddingVertical: 14, alignItems: 'center' },
  secondaryBtnText: { color: '#196450', fontSize: 16, fontWeight: '700' },
});