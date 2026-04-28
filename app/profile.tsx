import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { useRouter } from 'expo-router';
import { signOut } from '../services/firebase/auth';

export default function ProfileScreen() {
  const { profile, user, reset } = useAppStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();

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
      <View style={{ paddingTop: insets.top, backgroundColor: '#FAF8F4' }}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="chevron-back" size={26} color="#111" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>Profile</Text>
          <View style={styles.navSpacer} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileCard}>
          <View style={styles.avatarLarge}>
            <MaterialCommunityIcons name="account" size={44} color="#7A7A7A" />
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
  navBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  navBackBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 36,
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 28,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  avatarLarge: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    color: '#202124',
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  roleBadge: {
    backgroundColor: '#E6F4F1',
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 16,
    marginBottom: 10,
  },
  roleText: {
    color: '#196450',
    fontWeight: '700',
    fontSize: 12.5,
  },
  emailText: {
    color: '#777',
    fontSize: 14.5,
    textAlign: 'center',
  },
  section: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#222',
    marginBottom: 14,
    letterSpacing: -0.2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  infoText: {
    fontSize: 15.5,
    color: '#3F3F3F',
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
    paddingVertical: 15,
    borderRadius: 16,
  },
  logoutText: {
    color: '#D32F2F',
    fontWeight: '700',
    fontSize: 16,
    marginLeft: 8,
  }
});
