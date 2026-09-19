import React, { useState } from 'react';
import { Platform,  View, StyleSheet, ScrollView, TouchableOpacity  } from 'react-native';
import { Text, TextInput } from '../components/ui/TextFix';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useAppStore, calculateStreakAndPoints } from '../store/useAppStore';
import { useRouter } from 'expo-router';
import { signOut } from '../services/firebase/auth';
import { saveProfile } from '../services/firebase/firestore';

export default function ProfileScreen() {
  const { profile, user, reset, exerciseLogs, setProfile } = useAppStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  
  const { points } = React.useMemo(() => calculateStreakAndPoints(exerciseLogs), [exerciseLogs]);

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

  const handleSaveName = async () => {
    if (!profile || !user?.uid) return;
    try {
      const updatedProfile = { ...profile };
      if (profile.parentRole === 'parent') updatedProfile.parentName = editName;
      else if (profile.parentRole === 'teacher') (updatedProfile as any).teacherName = editName;
      else (updatedProfile as any).otherName = editName;
      
      await saveProfile(user.uid, updatedProfile);
      setProfile(updatedProfile);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save profile name:', error);
    }
  };

  const ListItem = ({ icon, title, value, isLast, onPress, rightIcon, color = '#111' }: any) => (
    <TouchableOpacity style={styles.listItem} onPress={onPress} disabled={!onPress}>
      <MaterialCommunityIcons name={icon} size={24} color={color} style={styles.listIcon} />
      <Text style={[styles.listTitle, { color }]}>{title}</Text>
      {value ? <Text style={styles.listValue}>{value}</Text> : null}
      {rightIcon ? <MaterialCommunityIcons name={rightIcon} size={20} color="#CCC" /> : null}
      {!isLast && <View style={styles.listSeparator} />}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.headerContainer, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={28} color="#111" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarSquare}>
            <MaterialCommunityIcons name="account" size={40} color="#7A7A7A" />
          </View>
          <View style={styles.profileTextContainer}>
            {isEditing ? (
              <TextInput
                style={styles.nameInput}
                value={editName}
                onChangeText={setEditName}
                autoFocus
                onSubmitEditing={handleSaveName}
              />
            ) : (
              <Text style={styles.name}>{getDisplayName()}</Text>
            )}
            <Text style={styles.emailText}>{user?.email}</Text>
          </View>
          {isEditing ? (
            <TouchableOpacity style={styles.editBtn} onPress={handleSaveName}>
              <MaterialCommunityIcons name="check" size={24} color="#2E7D32" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.editBtn} 
              onPress={() => {
                setEditName(getDisplayName());
                setIsEditing(true);
              }}
            >
              <MaterialCommunityIcons name="pencil" size={20} color="#111" />
            </TouchableOpacity>
          )}
        </View>

        {/* Child Details Card */}
        <View style={styles.card}>
          <ListItem 
            icon="baby-face-outline" 
            title="Child Name" 
            value={profile?.childName || 'Not Provided'} 
          />
          <ListItem 
            icon="calendar-blank-outline" 
            title="Age" 
            value={profile?.age ? `${profile.age} years old` : 'Not provided'} 
          />
          <ListItem 
            icon="school-outline" 
            title="Grade" 
            value={profile?.grade || 'Not provided'} 
          />
          <ListItem 
            icon="star-outline" 
            title="Total Points" 
            value={String(points)} 
            isLast 
          />
        </View>

        {/* Settings Card */}
        <View style={styles.card}>
          <ListItem 
            icon="bell-outline" 
            title="Notifications" 
          />
          <ListItem 
            icon="shield-account-outline" 
            title="Privacy & Security" 
          />
          <ListItem 
            icon="help-circle-outline" 
            title="Help & Support" 
          />
          <ListItem 
            icon="logout" 
            title="Log Out" 
            onPress={handleLogout} 
            isLast 
            color="#D32F2F"
          />
        </View>

        <View style={styles.footer}>
          <MaterialCommunityIcons name="brain" size={32} color="#CCC" style={{ marginBottom: 8 }} />
          <Text style={styles.footerText}>App version: 1.0.0</Text>
          <Text style={styles.footerText}>© NeuroTrack 2026</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  headerContainer: {
    backgroundColor: '#F5F5F5',
    paddingBottom: 10,
    paddingHorizontal: 10,
  },
  navBackBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  avatarSquare: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#EAEAEA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  profileTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 4,
  },
  nameInput: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#CCC',
    paddingVertical: 0,
  },
  emailText: {
    fontSize: 13,
    color: '#777',
  },
  editBtn: {
    padding: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 4,
    marginBottom: 20,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    position: 'relative',
  },
  listIcon: {
    marginRight: 16,
  },
  listTitle: {
    flex: 1,
    fontSize: 16,
    color: '#111',
  },
  listValue: {
    fontSize: 15,
    color: '#777',
  },
  listSeparator: {
    position: 'absolute',
    bottom: 0,
    left: 56,
    right: 16,
    height: 1,
    backgroundColor: '#F0F0F0',
  },
  footer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#AAA',
    marginBottom: 4,
  }
});
