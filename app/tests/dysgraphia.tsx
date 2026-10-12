import { useState } from 'react';
import { Platform, View, Text, StyleSheet, Image, ActivityIndicator, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Colors } from '../../constants/colors';
import { analyzeDysgraphia } from '../../services/scoring/dysgraphia';
import { uploadImageToCloudinary } from '../../services/cloudinary';
import { TestHistoryList } from '../../components/ui/TestHistoryList';
import { saveTestResult } from '../../services/firebase/firestore';

type Step = 'intro' | 'upload' | 'analyzing';

export default function DysgraphiaScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, setLatestResult, recentTests, currentChildId, addTestResult } = useAppStore();

  const dysgraphiaHistory = recentTests.filter(t => t.disorder === 'dysgraphia' && (!currentChildId || t.childId === currentChildId));

  const [currentStep, setCurrentStep] = useState<Step>('intro');
  const [imageUri, setImageUri] = useState<string | null>(null);
  
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], // Fixed deprecation warning
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      handleAnalyze(result.assets[0].uri, result.assets[0].base64);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert('Permission Refused', "You've refused to allow this app to access your camera!");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ 
      allowsEditing: true, 
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      handleAnalyze(result.assets[0].uri, result.assets[0].base64);
    }
  };

  const handleAnalyze = async (uri: string, base64Image: string) => {
    setImageUri(uri);
    setCurrentStep('analyzing');
    
    try {
      // 1. Submit the prediction job to the Gradio API and upload to Cloudinary in parallel
      const cloudinaryPromise = uploadImageToCloudinary(base64Image);

      const responsePromise = fetch('https://tsarthak7-dysgraphia.hf.space/gradio_api/call/predict_handwriting', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_HF_TOKEN}`
        },
        body: JSON.stringify({
          data: [
            {
              url: `data:image/jpeg;base64,${base64Image}`,
              meta: { _type: "gradio.FileData" }
            }
          ]
        })
      });
      
      const [cloudinaryUrl, response] = await Promise.all([cloudinaryPromise, responsePromise]);
      console.log("[DEBUG] Cloudinary URL returned to handleAnalyze:", cloudinaryUrl);
      
      const submitResult = await response.json();
      
      if (!submitResult.event_id) {
        throw new Error("Failed to start prediction. " + JSON.stringify(submitResult));
      }
      
      const eventId = submitResult.event_id;
      
      // 2. Fetch the results from the SSE stream
      const streamResponse = await fetch(`https://tsarthak7-dysgraphia.hf.space/gradio_api/call/predict_handwriting/${eventId}`, {
        headers: {
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_HF_TOKEN}`
        }
      });
      const streamText = await streamResponse.text();
      
      // 3. Parse the SSE stream to find the "complete" event data
      // Example format: 
      // event: complete
      // data: ["Dysgraphia screening result: YES", "Model-estimated dysgraphia probability: 85.0%"]
      const completeEventMatch = streamText.match(/event:\s*complete\s+data:\s*(\[.*\])/);
      
      if (!completeEventMatch) {
        // Check if there was an error event
        const errorMatch = streamText.match(/event:\s*error\s+data:\s*(.*)/);
        if (errorMatch) {
          throw new Error(errorMatch[1]);
        }
        throw new Error("Could not parse result from server.");
      }
      
      const resultData = JSON.parse(completeEventMatch[1]);
      
      const predictionStr = resultData[0];
      const probabilityStr = resultData[1];
      
      // Print results to the console as requested
      console.log("=== AI PREDICTION RESULT ===");
      console.log(predictionStr);
      console.log(probabilityStr);
      console.log("============================");
      
      const parsedResult = analyzeDysgraphia(predictionStr, probabilityStr, base64Image, cloudinaryUrl || undefined);
      
      // Save it to firebase if logged in
      if (user?.uid) {
        // Tag with current child
        if (currentChildId) {
          (parsedResult as any).childId = currentChildId;
        }
        // Firestore rejects undefined values — strip them before saving
        const resultToSave = Object.fromEntries(
          Object.entries(parsedResult as any).filter(([, v]) => v !== undefined)
        ) as any;
        await saveTestResult(user.uid, resultToSave);
        addTestResult(resultToSave);
      }

      setLatestResult(parsedResult);
      
      // Navigate directly to the results screen
      // Route directly to new Dysgraphia-specific result screen
      router.replace({ pathname: '/results/dysgraphia', params: { assessmentId: eventId } } as any);
      
    } catch (error: any) {
      console.error("API Error details:", error);
      Alert.alert('Analysis Failed', error.message || 'Could not connect to the model.');
      setCurrentStep('upload'); // Go back to upload step if it fails
    }
  };

  const handleBack = () => {
    if (currentStep === 'intro') {
      router.back();
    } else {
      setCurrentStep('intro');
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
            onPress={handleBack}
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
      {renderNavHeader('Dysgraphia Screening', true)}

      <Animated.ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={true}>
        
        {/* INTRO STEP */}
        {currentStep === 'intro' && (
          <Animated.View entering={FadeInDown.duration(400)}>
            <View style={{ marginTop: 8, marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>Handwriting & Dysgraphia Screening</Text>
              <Text style={styles.sectionSubtitle}>
                This screening uses our custom AI model to analyze handwriting samples for signs of dysgraphia, such as inconsistent letter sizing and spacing.
              </Text>
            </View>

            <Card variant="elevated" style={styles.warningCard}>
              <View style={styles.warningRow}>
                <Ionicons name="alert-circle" size={24} color="#DC2626" />
                <Text style={styles.warningCardText}>
                  <Text style={{ fontWeight: '800' }}>Important{'\n'}</Text>
                  This screening does not diagnose Dysgraphia. It is a preliminary screening tool powered by AI and does not replace assessment by a qualified professional.
                </Text>
              </View>
            </Card>

            <Button 
              label="Continue" 
              size="lg" 
              icon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />} 
              iconPosition="right"
              onPress={() => setCurrentStep('upload')} 
            />

            {/* Test History Section */}
            <View style={{ marginTop: 40, marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 16 }}>
                Past Results
              </Text>
              <TestHistoryList 
                results={dysgraphiaHistory} 
                onPressItem={(result) => {
                  setLatestResult(result);
                  router.push({ pathname: '/results/dysgraphia' });
                }}
                getChildName={(childId) => profile?.children?.find(c => c.id === childId)?.name || 'Unknown Child'}
              />
            </View>
          </Animated.View>
        )}

        {/* UPLOAD STEP */}
        {currentStep === 'upload' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            <View style={styles.successIconCircle}>
                <MaterialCommunityIcons name="pencil-outline" size={48} color={Colors.primary} />
            </View>
            <Text style={styles.successTitle}>Upload Handwriting</Text>
            <Text style={styles.successText}>
              Take a well-lit photo of a handwritten sentence on lined paper for the most accurate analysis.
            </Text>
            
            <Card variant="outlined" style={styles.listContainer}>
              <View style={styles.listItemRow}>
                 <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                 <Text style={styles.listItem}>Use lined paper</Text>
              </View>
              <View style={styles.listItemRow}>
                 <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                 <Text style={styles.listItem}>Write 2-3 sentences</Text>
              </View>
              <View style={styles.listItemRow}>
                 <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                 <Text style={styles.listItem}>Ensure good lighting</Text>
              </View>
            </Card>
            
            <View style={{ width: '100%', marginTop: 8, gap: 12 }}>
              <Button 
                label="Take Photo" 
                size="lg" 
                icon={<Ionicons name="camera-outline" size={20} color="#FFFFFF" />} 
                onPress={takePhoto} 
              />
              <Button 
                label="Choose from Gallery" 
                size="lg" 
                icon={<Ionicons name="images-outline" size={20} color="#FFFFFF" />} 
                onPress={pickImage} 
              />
            </View>
          </Animated.View>
        )}

        {/* ANALYZING STEP */}
        {currentStep === 'analyzing' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            {imageUri && (
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            )}
            <View style={{ marginTop: 32, marginBottom: 24 }}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
            <Text style={styles.successTitle}>AI is Analyzing...</Text>
            <Text style={styles.successText}>
              We are sending the handwriting sample to our Hugging Face model for processing. This may take a few seconds.
            </Text>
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

  warningCard: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', marginBottom: 16 },
  warningRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  warningCardText: { flex: 1, fontSize: 15, fontWeight: '500', color: '#991B1B', lineHeight: 22 },

  centerContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  
  successIconCircle: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 24, backgroundColor: '#F0FDF4' },
  successTitle: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 12, textAlign: 'center', letterSpacing: -0.5 },
  successText: { fontSize: 16, color: '#4B5563', textAlign: 'center', lineHeight: 24, marginBottom: 16 },
  
  listContainer: { width: '100%', marginBottom: 16, backgroundColor: '#FFFFFF', padding: 24 },
  listItemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  listItem: { fontSize: 16, color: '#374151', fontWeight: '600' },
  
  previewImage: { width: 200, height: 200, borderRadius: 16, resizeMode: 'cover', borderWidth: 2, borderColor: '#F3F4F6' },
});
