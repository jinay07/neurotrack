import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { createAdhdAssessment } from '../../services/firebase/assessment';

type Step = 'intro' | 'informant' | 'routing' | 'unsupported' | 'placeholder' | 'error';
type InformantSelection = 'parent' | 'teacher' | 'parent+teacher';

export default function ADHDScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAppStore();

  const [currentStep, setCurrentStep] = useState<Step>('intro');
  const [informant, setInformant] = useState<InformantSelection>(() => {
    if (profile?.parentRole === 'teacher') return 'teacher';
    return 'parent';
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleStart = () => {
    setCurrentStep('informant');
  };

  const handleInformantSelection = async () => {
    if (!profile?.age) {
      setErrorMessage('Child age is missing from your profile. Please update your onboarding information.');
      setCurrentStep('error');
      return;
    }
    if (!user?.uid) {
      setErrorMessage('User ID is missing. Please log in.');
      setCurrentStep('error');
      return;
    }

    const age = profile.age;
    const grade = profile.grade || 'Unknown';

    if (age < 6 || age > 17) {
      setCurrentStep('unsupported');
      return;
    }

    const questionnaireType = 'swan';

    setCurrentStep('routing');
    setIsProcessing(true);

    try {
      const assessmentId = await createAdhdAssessment(user.uid, age, grade, informant, questionnaireType);
      const startingInformant = informant === 'parent+teacher' ? 'parent' : informant;
      router.push({ pathname: '/tests/adhd/questionnaire', params: { assessmentId, informant: startingInformant } } as any);
    } catch (e: any) {
      setErrorMessage(e.message || 'Failed to create assessment.');
      setCurrentStep('error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Nav header */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="chevron-back" size={26} color="#111" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>ADHD Screening</Text>
          <View style={styles.navSpacer} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 60 }} showsVerticalScrollIndicator={true} style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        
        {/* INTRO STEP */}
        {currentStep === 'intro' && (
          <View>
            <View style={{ marginTop: 16, marginBottom: 20 }}>
              <Text style={styles.sectionTitle}>NeuroTrack ADHD Screening</Text>
              <Text style={styles.sectionSubtitle}>Preliminary screening & monitoring assessment</Text>
            </View>

            <View style={styles.infoBanner}>
              <MaterialCommunityIcons name="information-outline" size={24} color="#196450" />
              <Text style={styles.infoBannerText}>
                This is a preliminary screening and monitoring assessment. It combines information from a validated questionnaire with child performance tasks.
              </Text>
            </View>

            <View style={styles.warningBanner}>
              <Ionicons name="warning-outline" size={24} color="#C62828" />
              <Text style={styles.warningBannerText}>
                This assessment does NOT diagnose ADHD. It is not doctor approved, universally diagnostic, or 100% accurate. It does not provide a definitive diagnosis or percentage probability of ADHD.
              </Text>
            </View>

            <View style={styles.cardShadow}>
              <TouchableOpacity style={styles.ctaButton} activeOpacity={0.85} onPress={handleStart}>
                <Text style={styles.ctaButtonText}>Continue</Text>
                <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* INFORMANT STEP */}
        {currentStep === 'informant' && (
          <View>
            <View style={{ marginTop: 16, marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>Who is completing this assessment?</Text>
              <Text style={styles.sectionSubtitle}>Select the observer providing information</Text>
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

            <View style={[styles.cardShadow, { marginTop: 20 }]}>
              <TouchableOpacity style={styles.ctaButton} activeOpacity={0.85} onPress={handleInformantSelection}>
                <Text style={styles.ctaButtonText}>Proceed</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ROUTING STEP */}
        {currentStep === 'routing' && (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#196450" />
            <Text style={styles.loadingText}>Initializing Assessment...</Text>
          </View>
        )}

        {/* UNSUPPORTED STEP */}
        {currentStep === 'unsupported' && (
          <View style={styles.centerContent}>
             <View style={styles.errorIconCircle}>
                <Ionicons name="close-circle-outline" size={64} color="#C62828" />
              </View>
            <Text style={styles.errorTitle}>Unsupported Age</Text>
            <Text style={styles.errorText}>
              NeuroTrack's current ADHD screening protocol is designed for older children. A qualified professional can provide an age-appropriate developmental assessment.
            </Text>
            <View style={[styles.cardShadow, { marginTop: 24, width: '100%' }]}>
              <TouchableOpacity style={styles.cancelBtnFilled} activeOpacity={0.85} onPress={() => router.back()}>
                <Text style={styles.cancelBtnFilledText}>Return to Tests</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ERROR STEP */}
        {currentStep === 'error' && (
          <View style={styles.centerContent}>
             <View style={styles.errorIconCircle}>
                <Ionicons name="alert-circle-outline" size={64} color="#C62828" />
              </View>
            <Text style={styles.errorTitle}>Cannot Start Assessment</Text>
            <Text style={styles.errorText}>{errorMessage}</Text>
            <View style={[styles.cardShadow, { marginTop: 24, width: '100%' }]}>
              <TouchableOpacity style={styles.cancelBtnFilled} activeOpacity={0.85} onPress={() => router.back()}>
                <Text style={styles.cancelBtnFilledText}>Return to Tests</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* PLACEHOLDER STEP */}
        {currentStep === 'placeholder' && (
          <View style={styles.centerContent}>
            <View style={styles.successIconCircle}>
                <Ionicons name="checkmark-circle-outline" size={64} color="#196450" />
            </View>
            <Text style={styles.successTitle}>Questionnaire setup ready.</Text>
            <Text style={styles.successText}>The assessment has been successfully created in Firestore.</Text>
            <View style={[styles.cardShadow, { marginTop: 24, width: '100%' }]}>
              <TouchableOpacity style={styles.ctaButton} activeOpacity={0.85} onPress={() => router.back()}>
                <Text style={styles.ctaButtonText}>Done for now</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  sectionTitle: { fontSize: 24, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5, marginBottom: 6 },
  sectionSubtitle: { fontSize: 14, color: '#666', fontWeight: '500' },

  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9', borderRadius: 14, padding: 16, marginBottom: 16, gap: 12 },
  infoBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: '#196450', lineHeight: 20 },

  warningBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#FFEBEE', borderWidth: 1, borderColor: '#FFCDD2', borderRadius: 14, padding: 16, marginBottom: 32, gap: 12 },
  warningBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: '#C62828', lineHeight: 20 },

  cardShadow: { backgroundColor: '#FFFFFF', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  
  ctaButton: { backgroundColor: '#196450', borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  cancelBtnFilled: { backgroundColor: '#F5F5F5', borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center' },
  cancelBtnFilledText: { color: '#333', fontSize: 16, fontWeight: '600' },

  optionCard: { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 16, borderWidth: 2, borderColor: '#F0F0F0', marginBottom: 12, backgroundColor: '#FAFAFA' },
  optionCardSelected: { borderColor: '#196450', backgroundColor: '#F0F9F6' },
  
  radioCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#CCCCCC', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  radioCircleSelected: { borderColor: '#196450' },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#196450' },
  
  optionText: { fontSize: 16, fontWeight: '600', color: '#333' },
  optionTextSelected: { color: '#196450' },
  optionSubText: { fontSize: 13, color: '#666', marginTop: 4 },

  centerContent: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 12 },
  loadingText: { marginTop: 16, fontSize: 16, fontWeight: '600', color: '#196450' },
  
  errorIconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#FFEBEE', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  errorTitle: { fontSize: 22, fontWeight: '700', color: '#1A1A1A', marginBottom: 12, textAlign: 'center' },
  errorText: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22 },

  successIconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  successTitle: { fontSize: 22, fontWeight: '700', color: '#1A1A1A', marginBottom: 12, textAlign: 'center' },
  successText: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22 },
});