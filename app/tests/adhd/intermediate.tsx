import { useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function IntermediateScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { assessmentId } = useLocalSearchParams<{ assessmentId: string }>();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;
  const iconAnim = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(iconAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 6 }),
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 9 }),
      ]),
    ]).start();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top }}>
      <StatusBar style="dark" />

      <View style={styles.centerContent}>
        <Animated.View style={{ transform: [{ scale: iconAnim }], marginBottom: 28 }}>
          <View style={styles.successIconCircle}>
            <Ionicons name="checkmark-circle-outline" size={64} color="#196450" />
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }], alignItems: 'center', paddingHorizontal: 24 }}>
          <Text style={styles.successTitle}>Parent Questionnaire Complete</Text>
          <Text style={styles.successText}>
            Your responses have been saved.
          </Text>

          <View style={styles.infoBanner}>
            <Ionicons name="information-circle-outline" size={22} color="#196450" />
            <Text style={styles.infoBannerText}>
              Since you selected <Text style={{ fontWeight: '700' }}>Parent + Teacher</Text>, the Teacher version must also be completed before this assessment can proceed.{'\n\n'}
              Parent and teacher responses are kept <Text style={{ fontWeight: '700' }}>separate</Text>.
            </Text>
          </View>
        </Animated.View>
      </View>

      <Animated.View style={[{ paddingHorizontal: 20, paddingBottom: insets.bottom || 32 }, { opacity: fadeAnim }]}>
        <View style={styles.cardShadow}>
          <TouchableOpacity
            style={styles.ctaButton}
            activeOpacity={0.85}
            onPress={() =>
              router.replace({
                pathname: '/tests/adhd/questionnaire',
                params: { assessmentId, informant: 'teacher' },
              } as any)
            }
          >
            <Text style={styles.ctaButtonText}>Start Teacher Questionnaire</Text>
            <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.cancelBtnFilled}
          onPress={() => router.navigate('/(tabs)/dashboard' as any)}
          activeOpacity={0.7}
        >
          <Text style={styles.cancelBtnFilledText}>Complete later</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  successIconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontSize: 22, fontWeight: '700', color: '#1A1A1A', marginBottom: 12, textAlign: 'center' },
  successText: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9', borderRadius: 14, padding: 16, gap: 12 },
  infoBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: '#196450', lineHeight: 20 },
  cardShadow: { backgroundColor: '#FFFFFF', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12, marginBottom: 12 },
  ctaButton: { backgroundColor: '#196450', borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  cancelBtnFilled: { backgroundColor: '#F5F5F5', borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center' },
  cancelBtnFilledText: { color: '#333', fontSize: 16, fontWeight: '600' },
});
