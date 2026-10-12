import { useState, useRef } from 'react';
import { Platform,  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator  } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';

import { createAdhdAssessment } from '../../services/firebase/assessment';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Colors } from '../../constants/colors';
import { TestHistoryList } from '../../components/ui/TestHistoryList';

type Step = 'intro' | 'informant' | 'routing' | 'unsupported' | 'placeholder' | 'error';
type InformantSelection = 'parent' | 'teacher' | 'parent+teacher';

export default function ADHDScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, recentTests, currentChildId, setLatestResult } = useAppStore();

  const activeChild = profile?.children?.find(c => c.id === currentChildId);
  const adhdHistory = recentTests.filter(t => t.disorder === 'adhd' && (!currentChildId || t.childId === currentChildId));

  const [currentStep, setCurrentStep] = useState<Step>('intro');
  const [informant, setInformant] = useState<InformantSelection>(() => {
    if (profile?.parentRole === 'teacher') return 'teacher';
    return 'parent';
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showResearch, setShowResearch] = useState(false);
  const scrollRef = useRef<any>(null);

  const handleStart = () => {
    setCurrentStep('informant');
  };

  const handleInformantSelection = async () => {
    const age = activeChild?.age ?? profile?.age;
    const grade = activeChild?.grade ?? profile?.grade ?? 'Unknown';

    if (!age) {
      setErrorMessage('Child age is missing from your profile. Please update your onboarding information.');
      setCurrentStep('error');
      return;
    }
    if (!user?.uid) {
      setErrorMessage('User ID is missing. Please log in.');
      setCurrentStep('error');
      return;
    }

    if (age < 6 || age > 17) {
      setCurrentStep('unsupported');
      return;
    }

    const questionnaireType = 'swan';

    setCurrentStep('routing');
    setIsProcessing(true);

    try {
      const assessmentId = await createAdhdAssessment(user.uid, age, grade, informant, questionnaireType, currentChildId || undefined);
      const startingInformant = informant === 'parent+teacher' ? 'parent' : informant;
      // Proceed to the SWAN questionnaire
      router.push({ pathname: '/tests/adhd/questionnaire', params: { assessmentId, informant: startingInformant } } as any);
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to create assessment.');
      setCurrentStep('error');
    } finally {
      setIsProcessing(false);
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

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      {renderNavHeader('ADHD Screening', true)}

      <Animated.ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={true}>
        
        {/* INTRO STEP */}
        {currentStep === 'intro' && (
          <Animated.View entering={FadeInDown.duration(400)}>
            <View style={{ marginTop: 8, marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>NeuroTrack ADHD Screening</Text>
              <Text style={styles.sectionSubtitle}>
                Preliminary screening & monitoring assessment
              </Text>
            </View>

            <Card variant="elevated" style={styles.infoCard}>
              <View style={styles.infoRow}>
                <MaterialCommunityIcons name="information-outline" size={24} color="#196450" />
                <Text style={styles.infoCardText}>
                  This is a preliminary screening and monitoring assessment using the validated SWAN rating scale. It combines information from this questionnaire with child performance tasks.
                </Text>
              </View>
            </Card>

            <Card variant="elevated" style={styles.warningCard}>
              <View style={styles.warningRow}>
                <Ionicons name="alert-circle" size={24} color="#DC2626" />
                <Text style={styles.warningCardText}>
                  <Text style={{ fontWeight: '800' }}>Important{'\n'}</Text>
                  This assessment does NOT diagnose ADHD. It is not doctor approved, universally diagnostic, or 100% accurate. It does not provide a definitive diagnosis or percentage probability of ADHD.
                </Text>
              </View>
            </Card>

            {/* Research basis toggle */}
            <TouchableOpacity
              style={[styles.researchToggle, { width: '100%' }]}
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
              <Animated.View entering={FadeInDown.duration(250)} style={[styles.researchBox, { width: '100%', marginTop: 8 }]}>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Assessment</Text>
                  <Text style={styles.researchValue}>SWAN Rating Scale</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Organisation</Text>
                  <Text style={styles.researchValue}>Swanson, Nolan, and Pelham</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Application</Text>
                  <Text style={styles.researchValue}>ADHD Symptoms & Behavior</Text>
                </View>
                <Text style={[styles.researchText, { marginTop: 10, fontSize: 12, color: '#9CA3AF' }]}>
                  The SWAN Rating Scale captures a normal distribution of behavior, allowing observation of both strengths and weaknesses.
                </Text>
              </Animated.View>
            )}

            <View style={{ width: '100%', marginTop: 16 }}>
              <Button 
                label="Continue" 
                size="lg" 
                icon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />} 
                iconPosition="right"
                onPress={handleStart} 
              />
            </View>

            {/* Test History Section */}
            <View style={{ marginTop: 40, marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 16 }}>
                Past Results
              </Text>
              <TestHistoryList 
                results={adhdHistory} 
                onPressItem={(result) => {
                  setLatestResult(result);
                  router.push({ pathname: '/results/adhd' });
                }}
                getChildName={(childId) => profile?.children?.find(c => c.id === childId)?.name || 'Unknown Child'}
              />
            </View>
          </Animated.View>
        )}

        {/* INFORMANT STEP */}
        {currentStep === 'informant' && (
          <Animated.View entering={FadeInDown.duration(300)}>
            <View style={{ marginTop: 8, marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>Who is completing this assessment?</Text>
              <Text style={styles.sectionSubtitle}>
                Select the observer providing information
              </Text>
            </View>

            <TouchableOpacity 
              style={[styles.optionCard, informant === 'parent' && styles.optionCardSelected]} 
              onPress={() => setInformant('parent')}
              activeOpacity={0.7}
            >
              <View style={[styles.radioCircle, informant === 'parent' && styles.radioCircleSelected]}>
                {informant === 'parent' && <View style={styles.radioInner} />}
              </View>
              <Text style={[styles.optionText, informant === 'parent' && styles.optionTextSelected]}>Parent</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.optionCard, informant === 'teacher' && styles.optionCardSelected]} 
              onPress={() => setInformant('teacher')}
              activeOpacity={0.7}
            >
              <View style={[styles.radioCircle, informant === 'teacher' && styles.radioCircleSelected]}>
                {informant === 'teacher' && <View style={styles.radioInner} />}
              </View>
              <Text style={[styles.optionText, informant === 'teacher' && styles.optionTextSelected]}>Teacher</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.optionCard, informant === 'parent+teacher' && styles.optionCardSelected]} 
              onPress={() => setInformant('parent+teacher')}
              activeOpacity={0.7}
            >
              <View style={[styles.radioCircle, informant === 'parent+teacher' && styles.radioCircleSelected]}>
                {informant === 'parent+teacher' && <View style={styles.radioInner} />}
              </View>
              <View>
                <Text style={[styles.optionText, informant === 'parent+teacher' && styles.optionTextSelected]}>Parent + Teacher</Text>
                <Text style={styles.optionSubText}>Separate assessments will be created</Text>
              </View>
            </TouchableOpacity>

            <View style={{ width: '100%', marginTop: 8 }}>
              <Button 
                label="Proceed" 
                size="lg" 
                onPress={handleInformantSelection} 
              />
            </View>
          </Animated.View>
        )}

        {/* ROUTING STEP */}
        {currentStep === 'routing' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Initializing Assessment...</Text>
          </Animated.View>
        )}

        {/* UNSUPPORTED STEP */}
        {currentStep === 'unsupported' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            <View style={styles.errorIconCircle}>
                <Ionicons name="close-circle-outline" size={64} color="#DC2626" />
            </View>
            <Text style={styles.errorTitle}>Unsupported Age</Text>
            <Text style={styles.errorText}>
              NeuroTrack's current ADHD screening protocol is designed for older children. A qualified professional can provide an age-appropriate developmental assessment.
            </Text>
            
            <View style={{ width: '100%', marginTop: 8 }}>
              <Button 
                label="Return to Tests" 
                variant="secondary"
                size="lg" 
                onPress={() => router.back()} 
              />
            </View>
          </Animated.View>
        )}

        {/* ERROR STEP */}
        {currentStep === 'error' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            <View style={styles.errorIconCircle}>
                <Ionicons name="alert-circle-outline" size={64} color="#DC2626" />
            </View>
            <Text style={styles.errorTitle}>Cannot Start Assessment</Text>
            <Text style={styles.errorText}>{errorMessage}</Text>
            
            <View style={{ width: '100%', marginTop: 8 }}>
              <Button 
                label="Return to Tests" 
                variant="secondary"
                size="lg" 
                onPress={() => router.back()} 
              />
            </View>
          </Animated.View>
        )}

      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scrollContent: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 60, flexGrow: 1 },
  navBar: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#111827', letterSpacing: -0.3 },
  navSpacer: { width: 44 },

  sectionTitle: { fontSize: 28, fontWeight: '900', color: '#111827', letterSpacing: -0.5, marginBottom: 8 },
  sectionSubtitle: { fontSize: 16, color: '#4B5563', fontWeight: '500', lineHeight: 24 },

  infoCard: { backgroundColor: '#F0F9F6', borderColor: '#C8E6C9', marginBottom: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  infoCardText: { flex: 1, fontSize: 15, fontWeight: '500', color: '#196450', lineHeight: 22 },

  warningCard: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', marginBottom: 16 },
  warningRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  warningCardText: { flex: 1, fontSize: 15, fontWeight: '500', color: '#991B1B', lineHeight: 22 },

  centerContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  
  errorIconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  errorTitle: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 12, textAlign: 'center', letterSpacing: -0.5 },
  errorText: { fontSize: 16, color: '#4B5563', textAlign: 'center', lineHeight: 24, marginBottom: 8 },

  loadingText: { marginTop: 16, fontSize: 16, fontWeight: '600', color: Colors.primary },
  
  optionCard: { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 16, borderWidth: 2, borderColor: '#F0F0F0', marginBottom: 12, backgroundColor: '#FAFAFA' },
  optionCardSelected: { borderColor: Colors.primary, backgroundColor: '#F0F9F6' },
  radioCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#CCCCCC', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  radioCircleSelected: { borderColor: Colors.primary },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.primary },
  optionText: { fontSize: 16, fontWeight: '600', color: '#333' },
  optionTextSelected: { color: Colors.primary },
  optionSubText: { fontSize: 13, color: '#666', marginTop: 2 },

  researchToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12 },
  researchToggleText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  researchBox: { backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  researchText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  researchRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  researchLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', width: 90 },
  researchValue: { fontSize: 12, color: '#374151', flex: 1, flexWrap: 'wrap' },
});
