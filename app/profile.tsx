import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { Colors } from '../constants/colors';
import { useRouter } from 'expo-router';
import { signOut } from '../services/firebase/auth';

export default function ProfileScreen() {
  const { profile, user, reset } = useAppStore();
  const router = useRouter();

  const handleLogout = () => {
    signOut().then(() => {
      reset();
      router.replace('/(auth)/login');
    });
  };

  const getDisplayName = () => {
    if (!profile) return 'User';
    if (profile.parentRole === 'parent') return profile.parentName || 'Parent';
    if (profile.parentRole === 'teacher') return (profile as any).teacherName || 'Teacher';
    return (profile as any).otherName || 'User';
  };

  const getRoleBadge = () => {
    if (!profile?.parentRole) return 'User';
    return profile.parentRole.charAt(0).toUpperCase() + profile.parentRole.slice(1);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileCard}>
          <View style={styles.avatarLarge}>
            <MaterialCommunityIcons name="account" size={48} color="#999" />
          </View>
          <Text style={styles.name}>{getDisplayName()}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{getRoleBadge()}</Text>
          </View>
          <Text style={styles.emailText}>{user?.email}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Child Details</Text>
          <View style={styles.infoRow}>
             <MaterialCommunityIcons name="baby-face-outline" size={22} color="#555" />
             <Text style={styles.infoText}>{profile?.childName || 'Not Provided'}</Text>
          </View>
          <View style={styles.infoRow}>
             <MaterialCommunityIcons name="calendar-blank-outline" size={22} color="#555" />
             <Text style={styles.infoText}>{profile?.age ? `${profile.age} years old` : 'Age not provided'}</Text>
          </View>
          <View style={styles.infoRow}>
             <MaterialCommunityIcons name="school-outline" size={22} color="#555" />
             <Text style={styles.infoText}>{profile?.grade || 'Grade not provided'}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <TouchableOpacity style={styles.settingsRow}>
             <MaterialCommunityIcons name="bell-outline" size={22} color="#555" />
             <Text style={styles.settingsText}>Notifications</Text>
             <MaterialCommunityIcons name="chevron-right" size={22} color="#CCC" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingsRow}>
             <MaterialCommunityIcons name="shield-account-outline" size={22} color="#555" />
             <Text style={styles.settingsText}>Privacy & Security</Text>
             <MaterialCommunityIcons name="chevron-right" size={22} color="#CCC" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingsRow}>
             <MaterialCommunityIcons name="help-circle-outline" size={22} color="#555" />
             <Text style={styles.settingsText}>Help & Support</Text>
             <MaterialCommunityIcons name="chevron-right" size={22} color="#CCC" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={20} color="#D32F2F" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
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
    paddingVertical: 12,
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
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: '#333',
    marginBottom: 8,
  },
  roleBadge: {
    backgroundColor: '#E6F4F1',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  roleText: {
    color: '#196450',
    fontWeight: '700',
    fontSize: 12,
  },
  emailText: {
    color: '#777',
    fontSize: 14,
  },
  section: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoText: {
    fontSize: 15,
    color: '#444',
    marginLeft: 12,
    flex: 1,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  settingsText: {
    fontSize: 15,
    color: '#444',
    marginLeft: 12,
    flex: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFEBEE',
    paddingVertical: 16,
    borderRadius: 16,
  },
  logoutText: {
    color: '#D32F2F',
    fontWeight: '700',
    fontSize: 16,
    marginLeft: 8,
  }
});
