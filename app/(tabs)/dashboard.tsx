import { useEffect, useState } from 'react';
import { View, Text, ScrollView, RefreshControl, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { useAppStore } from '../../store/useAppStore';
import { getDashboardData } from '../../services/firebase/firestore';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { user, profile, recentTests, exerciseLogs, setRecentTests, setExerciseLogs, setProfile } = useAppStore();
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const loadData = async () => {
    if (!user) return;
    try {
      const { profile: p, recentTests: tests, exerciseLogs: logs } = await getDashboardData(user.uid);
      if (p) setProfile(p);
      setRecentTests(tests);
      setExerciseLogs(logs);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getDisplayName = () => {
    if (!profile) return 'User';
    if (profile.parentRole === 'parent') return profile.parentName?.split(' ')[0] || 'Parent';
    if (profile.parentRole === 'teacher') return (profile as any).teacherName?.split(' ')[0] || 'Teacher';
    if (profile.parentRole === 'other' && profile.otherRoleDesc) {
      return (profile as any)[`${profile.otherRoleDesc.split(' ')[0].toLowerCase()}Name`]?.split(' ')[0] || 'User';
    }
    return (profile as any).otherName?.split(' ')[0] || 'User';
  };

  const categoriesList = [
    { id: 'dyslexia',   title: 'Reading',    subtitle: 'Reading & Spelling', icon: 'book-open-variant', color: '#E8F5E9', iconColor: '#2E7D32' },
    { id: 'dysgraphia', title: 'Handwriting', subtitle: 'Writing Analysis',   icon: 'lead-pencil',       color: '#FFF3E0', iconColor: '#EF6C00' },
    { id: 'asd',        title: 'Social',     subtitle: 'Social Patterns',    icon: 'puzzle-outline',    color: '#E3F2FD', iconColor: '#1565C0' },
    { id: 'adhd',       title: 'Focus',      subtitle: 'Focus & Attention',  icon: 'lightning-bolt',    color: '#FCE4EC', iconColor: '#C2185B' },
  ];

  const calculateOverallProgress = () => {
    if (exerciseLogs.length === 0) return 0;
    const exerciseScore = exerciseLogs.length * 10; // 10% per exercise
    return Math.min(100, exerciseScore);
  };

  const getCatProgress = (cat: 'focus' | 'reading' | 'handwriting' | 'social') => {
    let eCount = 0;
    
    switch(cat) {
      case 'focus':
        eCount = exerciseLogs.filter(e => e.disorder === 'adhd').length;
        break;
      case 'reading':
        eCount = exerciseLogs.filter(e => e.disorder === 'dyslexia').length;
        break;
      case 'handwriting':
        eCount = exerciseLogs.filter(e => e.disorder === 'dysgraphia').length;
        break;
      case 'social':
        eCount = exerciseLogs.filter(e => e.disorder === 'asd').length;
        break;
    }
    return Math.min(100, eCount * 25);
  };

  const getProgressColor = (value: number) => {
    if (value > 100) return '#C62828'; // Red
    if (value > 60) return '#2E7D32';  // Green
    return '#FFD600'; // Yellow
  };

  const overallProgress = calculateOverallProgress();
  const progressColor = getProgressColor(overallProgress);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Dark Header Background */}
      <View style={[styles.darkHeader, { paddingTop: insets.top + 20 }]}>
        <View style={styles.promoContent}>
          <Text style={styles.promoTitle}>NeuroTrack Premium</Text>
          <Text style={styles.promoSubtitle}>Unlock deep insights & personalized plans for your child.</Text>
          <TouchableOpacity style={styles.promoButton}>
            <Text style={styles.promoButtonText}>Upgrade Now</Text>
          </TouchableOpacity>
        </View>
        {/* Placeholder for 3D graphic */}
        <View style={styles.promoGraphic}>
          <Text style={{ fontSize: 50 }}>🎁</Text>
        </View>
      </View>

      {/* Main Overlapping Content */}
      <LinearGradient
        colors={['#C8E6E2', '#FFFFFF', '#EDE8F5', '#F0D9E0']}
        locations={[0, 0.4, 0.75, 1]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.mainSheet}
      >
        <ScrollView 
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={true}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Top Profile Row */}
          <View style={styles.profileRow}>
            <TouchableOpacity style={styles.avatar} onPress={() => router.push('/profile' as any)}>
              <MaterialCommunityIcons name="account-outline" size={24} color="#555" />
            </TouchableOpacity>
            
            <View style={styles.headerRight}>
              <View style={styles.badge}>
                <MaterialCommunityIcons name="crown-outline" size={16} color="#196450" />
                <Text style={styles.badgeText}>Free Plan</Text>
              </View>
              <TouchableOpacity style={styles.todayDropdown}>
                <Text style={styles.todayText}>Today</Text>
                <MaterialCommunityIcons name="chevron-down" size={16} color="#333" />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Your Activities</Text>

          {/* Main Activity Card (like Track Food) */}
          <View style={styles.mainCard}>
            <View style={styles.mainCardHeader}>
              <View style={styles.mainCardIcon}>
                <MaterialCommunityIcons name="brain" size={24} color="#EF6C00" />
              </View>
              <View style={styles.mainCardTitleContainer}>
                <Text style={styles.mainCardTitle}>Daily Exercises</Text>
                <Text style={styles.mainCardSubtitle}>{exerciseLogs.length} Completed</Text>
              </View>
              <TouchableOpacity style={styles.iconBtn}>
                <MaterialCommunityIcons name="history" size={20} color="#555" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconBtnFilled}>
                <MaterialCommunityIcons name="plus" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Overall Progress Bar */}
            <View style={{ marginBottom: 20 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={styles.progressLabel}>Overall Progress</Text>
                <Text style={[styles.progressLabel, { color: progressColor, fontWeight: '700' }]}>{overallProgress}%</Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${Math.min(100, overallProgress)}%`, backgroundColor: progressColor }]} />
              </View>
              {overallProgress > 100 && (
                <Text style={{ fontSize: 11, color: '#C62828', fontWeight: '600', marginTop: 4 }}>
                  Maximum daily goal exceeded! 🚀
                </Text>
              )}
            </View>

            {/* Detailed Progress Bars */}
            <View style={styles.progressGrid}>
              <View style={styles.progressCol}>
                <Text style={styles.progressLabel}>Focus: {getCatProgress('focus')}%</Text>
                <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getCatProgress('focus')}%`, backgroundColor: getProgressColor(getCatProgress('focus')) }]} /></View>
              </View>
              <View style={styles.progressCol}>
                <Text style={styles.progressLabel}>Reading: {getCatProgress('reading')}%</Text>
                <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getCatProgress('reading')}%`, backgroundColor: getProgressColor(getCatProgress('reading')) }]} /></View>
              </View>
              <View style={styles.progressCol}>
                <Text style={styles.progressLabel}>Handwriting: {getCatProgress('handwriting')}%</Text>
                <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getCatProgress('handwriting')}%`, backgroundColor: getProgressColor(getCatProgress('handwriting')) }]} /></View>
              </View>
              <View style={styles.progressCol}>
                <Text style={styles.progressLabel}>Social: {getCatProgress('social')}%</Text>
                <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${getCatProgress('social')}%`, backgroundColor: getProgressColor(getCatProgress('social')) }]} /></View>
              </View>
            </View>

            <TouchableOpacity style={styles.giftBanner}>
              <MaterialCommunityIcons name="gift-outline" size={18} color="#196450" />
              <Text style={styles.giftBannerText}>Take 2 tests to unlock your first badge</Text>
              <MaterialCommunityIcons name="arrow-right-circle-outline" size={20} color="#196450" />
            </TouchableOpacity>
          </View>

          {/* List of other trackers/tests */}
          <View style={styles.listContainer}>
            {categoriesList.map((cat, idx) => (
              <View key={cat.id}>
                <TouchableOpacity style={styles.listItem} onPress={() => router.push(`/(tabs)/tests` as any)}>
                  <View style={[styles.listIconBox, { borderColor: cat.color }]}>
                    <MaterialCommunityIcons name={cat.icon as any} size={20} color={cat.iconColor} />
                  </View>
                  <View style={styles.listTextContainer}>
                    <Text style={styles.listTitle}>{cat.title}</Text>
                    <Text style={styles.listSubtitle}>{cat.subtitle}</Text>
                  </View>
                  <View style={styles.listActionBtn}>
                    <MaterialCommunityIcons name="plus" size={16} color="#555" />
                  </View>
                </TouchableOpacity>
                {idx < categoriesList.length - 1 && <View style={styles.divider} />}
              </View>
            ))}

            <TouchableOpacity style={styles.trackMoreBtn}>
              <View style={styles.trackMoreIcon}>
                <MaterialCommunityIcons name="plus" size={16} color="#196450" />
              </View>
              <Text style={styles.trackMoreText}>Explore More</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Recent Results</Text>
          
          {recentTests.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconGroup}>
                <View style={[styles.emptyCardIcon, { backgroundColor: '#FCE4EC', zIndex: 1, transform: [{ rotate: '-10deg' }, { translateX: 10 }] }]}>
                  <MaterialCommunityIcons name="puzzle-outline" size={28} color="#C2185B" />
                </View>
                <View style={[styles.emptyCardIcon, { backgroundColor: '#FFF3E0', zIndex: 3, transform: [{ scale: 1.1 }] }]}>
                  <MaterialCommunityIcons name="brain" size={32} color="#EF6C00" />
                </View>
                <View style={[styles.emptyCardIcon, { backgroundColor: '#E3F2FD', zIndex: 1, transform: [{ rotate: '10deg' }, { translateX: -10 }] }]}>
                  <MaterialCommunityIcons name="book-open-variant" size={28} color="#1565C0" />
                </View>
              </View>
              <Text style={styles.emptyTitle}>Nothing Tracked Yet!</Text>
              <Text style={styles.emptySubtitle}>
                Take a screening test for your child to get detailed feedback & suggestions.
              </Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/(tabs)/tests')}>
                <Text style={styles.emptyBtnText}>Screen Now</Text>
              </TouchableOpacity>
            </View>
          ) : (
            recentTests.slice(0, 3).map((test, index) => (
              <View key={index} style={styles.resultCard}>
                <View style={styles.resultDetails}>
                   <Text style={styles.resultTitle}>{test.disorder.toUpperCase()}</Text>
                   <Text style={styles.resultDate}>{new Date(test.date).toLocaleDateString()}</Text>
                </View>
                <View style={[styles.riskBadge, { backgroundColor: test.riskLevel === 'High' ? '#FFEBEE' : test.riskLevel === 'Medium' ? '#FFF3E0' : '#E8F5E9' }]}>
                   <Text style={[styles.riskText, { color: test.riskLevel === 'High' ? '#C62828' : test.riskLevel === 'Medium' ? '#EF6C00' : '#2E7D32' }]}>{test.riskLevel} Risk</Text>
                </View>
              </View>
            ))
          )}

        </ScrollView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#292831', // Dark header background
  },
  darkHeader: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  promoContent: {
    flex: 1,
    paddingRight: 16,
  },
  promoTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  promoSubtitle: {
    fontSize: 14,
    color: '#D1D1D1',
    lineHeight: 20,
    marginBottom: 16,
  },
  promoButton: {
    backgroundColor: '#E7C873', // Yellow button like in image
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  promoButtonText: {
    color: '#292831',
    fontWeight: '700',
    fontSize: 14,
  },
  promoGraphic: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainSheet: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    marginBottom: 24,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EAECEF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F4F1',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CDE5E0',
  },
  badgeText: {
    color: '#196450',
    fontWeight: '700',
    fontSize: 12,
    marginLeft: 6,
  },
  todayDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAECEF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  todayText: {
    color: '#333',
    fontWeight: '600',
    fontSize: 13,
    marginRight: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  mainCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  mainCardIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFF3E0',
    borderWidth: 2,
    borderColor: '#FFE0B2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainCardTitleContainer: {
    flex: 1,
    marginLeft: 16,
  },
  mainCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  mainCardSubtitle: {
    fontSize: 13,
    color: '#777',
    marginTop: 2,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  iconBtnFilled: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#EF6C00',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  progressGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  progressCol: {
    width: '48%',
    marginBottom: 16,
  },
  progressLabel: {
    fontSize: 12,
    color: '#777',
    fontWeight: '500',
    marginBottom: 6,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: '#F0F0F0',
    borderRadius: 2,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#196450',
    borderRadius: 2,
  },
  giftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9F6',
    padding: 12,
    borderRadius: 12,
  },
  giftBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#196450',
    fontWeight: '600',
    marginLeft: 8,
  },
  listContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  listIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
  },
  listSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  listActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DDD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginLeft: 60,
  },
  trackMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  trackMoreIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0F9F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackMoreText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#196450',
    marginLeft: 16,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 20,
  },
  emptyIconGroup: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 24,
    height: 80,
  },
  emptyCardIcon: {
    width: 60,
    height: 70,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111',
    marginBottom: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyBtn: {
    backgroundColor: '#196450',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  emptyBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  resultDetails: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  resultDate: {
    fontSize: 12,
    color: '#888',
  },
  riskBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  riskText: {
    fontSize: 12,
    fontWeight: '700',
  }
});