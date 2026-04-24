import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function AddScreen() {
  const router = useRouter();

  const options = [
    { title: 'Dyslexia Test', icon: 'book-open-variant', color: '#EF6C00' },
    { title: 'Dysgraphia Test', icon: 'lead-pencil', color: '#C2185B' },
    { title: 'ASD Screening', icon: 'puzzle-outline', color: '#1565C0' },
    { title: 'ADHD Screening', icon: 'lightning-bolt', color: '#2E7D32' },
    { title: 'Daily Exercise', icon: 'brain', color: '#673AB7' },
    { title: 'Quick Log', icon: 'clipboard-text-outline', color: '#00838F' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="close" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>What Would You Like to Track?</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.listCard}>
          {options.map((opt, index) => (
            <TouchableOpacity key={index} style={styles.optionRow} onPress={() => router.push('/(tabs)/tests')}>
              <View style={styles.iconContainer}>
                 <MaterialCommunityIcons name={opt.icon as any} size={24} color={opt.color} />
              </View>
              <Text style={styles.optionTitle}>{opt.title}</Text>
              <MaterialCommunityIcons name="chevron-right" size={24} color="#CCC" />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F4',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FAF8F4',
  },
  backBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  scrollContent: {
    padding: 24,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  iconContainer: {
    width: 40,
    alignItems: 'flex-start',
  },
  optionTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  }
});
