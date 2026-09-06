import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export default function CompletionScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.iconCircle}>
        <Ionicons name="checkmark-circle" size={56} color="#196450" />
      </View>
      <Text style={styles.title}>Questionnaire Complete</Text>
      <Text style={styles.text}>
        Your responses have been successfully saved to the assessment.
        {"\n\n"}
        Next stages (such as Cognitive Tasks and Functional Impact) will be available in the future.
      </Text>
      
      <View style={styles.cardShadow}>
        <TouchableOpacity 
          style={styles.ctaButton} 
          activeOpacity={0.85} 
          onPress={() => router.replace('/(tabs)/dashboard')}
        >
          <Text style={styles.ctaButtonText}>Return to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', padding: 24 },
  iconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  title: { fontSize: 24, fontWeight: '800', color: '#111', marginBottom: 16, textAlign: 'center' },
  text: { fontSize: 16, color: '#666', textAlign: 'center', lineHeight: 24, marginBottom: 40 },
  cardShadow: { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 10 },
  ctaButton: { backgroundColor: '#196450', borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center' },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' }
});
