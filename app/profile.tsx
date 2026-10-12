import React, { useState, useRef, useEffect } from 'react';
import { Platform, View, StyleSheet, ScrollView, TouchableOpacity, Modal, Alert, Keyboard, Animated } from 'react-native';
import { Text, TextInput } from '../components/ui/TextFix';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useAppStore, calculateStreakAndPoints, formatGradeDisplay } from '../store/useAppStore';
import { useRouter } from 'expo-router';
import { signOut } from '../services/firebase/auth';
import { saveProfile } from '../services/firebase/firestore';

export default function ProfileScreen() {
  const { profile, user, reset, exerciseLogs, setProfile } = useAppStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  
  const [showAddChild, setShowAddChild] = useState(false);
  const [newChildName, setNewChildName] = useState('');
  const [newChildAge, setNewChildAge] = useState('');
  const [newChildGrade, setNewChildGrade] = useState('');
  const ageRef = useRef<any>(null);
  const gradeRef = useRef<any>(null);
  const keyboardPaddingAnim = useRef(new Animated.Value(0)).current;
  const lockedOffsetRef = useRef<number>(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const h = e.endCoordinates?.height || 0;
      // On iOS, shift slightly down by 26px to eliminate the gap between card and keyboard
      const targetOffset = Math.max(0, h - (Platform.OS === 'ios' ? 26 : 0));

      // Lock offset so subsequent focus events (e.g. focusing Age or Grade)
      // do not recalculate or jump higher
      if (lockedOffsetRef.current === 0) {
        lockedOffsetRef.current = targetOffset;
        Animated.timing(keyboardPaddingAnim, {
          toValue: targetOffset,
          duration: Platform.OS === 'ios' ? (e.duration || 250) : 150,
          useNativeDriver: false,
        }).start();
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, (e) => {
      lockedOffsetRef.current = 0;
      Animated.timing(keyboardPaddingAnim, {
        toValue: 0,
        duration: Platform.OS === 'ios' ? (e.duration || 250) : 150,
        useNativeDriver: false,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const closeAddChildModal = () => {
    Keyboard.dismiss();
    lockedOffsetRef.current = 0;
    keyboardPaddingAnim.setValue(0);
    setShowAddChild(false);
    setNewChildName('');
    setNewChildAge('');
    setNewChildGrade('');
  };
  
  const { points } = React.useMemo(() => calculateStreakAndPoints(exerciseLogs), [exerciseLogs]);

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => {
          signOut().then(() => {
            reset();
            if (router.canDismiss()) {
              router.dismissAll();
            }
            router.replace('/(auth)/login');
          });
        },
      },
    ]);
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

  const handleAddChild = async () => {
    if (!newChildName || !newChildAge || !newChildGrade) {
      Alert.alert('Error', 'Please fill out all fields');
      return;
    }
    const ageNum = parseInt(newChildAge, 10);
    if (!profile || !user?.uid) return;

    try {
      const newChild = {
        id: Date.now().toString(),
        name: newChildName,
        age: ageNum,
        grade: newChildGrade,
      };
      const updatedProfile = {
        ...profile,
        children: [...(profile.children || []), newChild],
      };
      await saveProfile(user.uid, updatedProfile);
      setProfile(updatedProfile);
      closeAddChildModal();
    } catch (error) {
      console.error('Failed to add child:', error);
    }
  };

  const handleRemoveChild = (childId: string) => {
    Alert.alert('Remove Child', 'Are you sure you want to remove this child profile?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        if (!profile || !user?.uid) return;
        try {
          const updatedProfile = {
            ...profile,
            children: (profile.children || []).filter((c) => c.id !== childId),
          };
          await saveProfile(user.uid, updatedProfile);
          setProfile(updatedProfile);
        } catch (error) {
          console.error('Failed to remove child:', error);
        }
      }}
    ]);
  };

  const ListItem = ({ icon, title, value, isLast, onPress, rightIcon, onRightIconPress, color = '#111' }: any) => (
    <TouchableOpacity style={styles.listItem} onPress={onPress} disabled={!onPress}>
      <MaterialCommunityIcons name={icon} size={24} color={color} style={styles.listIcon} />
      <Text style={[styles.listTitle, { color }]}>{title}</Text>
      {value ? <Text style={styles.listValue}>{value}</Text> : null}
      {rightIcon ? (
        <TouchableOpacity onPress={onRightIconPress} disabled={!onRightIconPress} hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
          <MaterialCommunityIcons name={rightIcon} size={20} color={onRightIconPress ? '#D32F2F' : '#CCC'} />
        </TouchableOpacity>
      ) : null}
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

        {/* Children Details */}
        <Text style={styles.sectionTitle}>Your Children</Text>
        {(profile?.children || []).map((child) => (
          <View key={child.id} style={styles.card}>
            <ListItem 
              icon="baby-face-outline" 
              title="Child Name" 
              value={child.name || 'Not Provided'} 
              rightIcon="delete-outline"
              onRightIconPress={() => handleRemoveChild(child.id)}
            />
            <ListItem 
              icon="calendar-blank-outline" 
              title="Age" 
              value={child.age ? `${child.age} years old` : 'Not provided'} 
            />
            <ListItem 
              icon="school-outline" 
              title="Grade" 
              value={child.grade || child.age ? formatGradeDisplay(child.grade, child.age) : 'Not provided'} 
              isLast 
            />
          </View>
        ))}

        <TouchableOpacity 
          style={[styles.card, { alignItems: 'center', paddingVertical: 16 }]}
          onPress={() => setShowAddChild(true)}
        >
          <Text style={{ color: '#196450', fontWeight: '700', fontSize: 16 }}>+ Add Another Child</Text>
        </TouchableOpacity>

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

      {/* Add Child Modal */}
      <Modal
        visible={showAddChild}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={closeAddChildModal}
      >
        <Animated.View style={[styles.modalOverlay, { paddingBottom: keyboardPaddingAnim }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeAddChildModal}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalDragIndicator} />
            <Text style={styles.modalTitle}>Add Child</Text>
            
            <Text style={styles.inputLabel}>Child Name</Text>
            <TextInput
              style={styles.modalInput}
              value={newChildName}
              onChangeText={setNewChildName}
              placeholder="e.g. Alex"
              returnKeyType="next"
              onSubmitEditing={() => ageRef.current?.focus()}
            />
            
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Age</Text>
                <TextInput
                  ref={ageRef}
                  style={styles.modalInput}
                  value={newChildAge}
                  onChangeText={(val) => {
                    const digits = val.replace(/[^0-9]/g, '');
                    setNewChildAge(digits);
                    if (digits) {
                      const numAge = parseInt(digits, 10);
                      if (!isNaN(numAge) && numAge > 0) {
                        const autoGrade = numAge <= 5 ? 'Kindergarten / Grade 1' : String(Math.min(12, numAge - 5));
                        setNewChildGrade(autoGrade);
                      }
                    } else {
                      setNewChildGrade('');
                    }
                  }}
                  placeholder="e.g. 5"
                  keyboardType="numeric"
                  maxLength={2}
                  returnKeyType="next"
                  onSubmitEditing={() => gradeRef.current?.focus()}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Grade</Text>
                <TextInput
                  ref={gradeRef}
                  style={styles.modalInput}
                  value={newChildGrade}
                  onChangeText={setNewChildGrade}
                  placeholder="e.g. Kindergarten / Grade 1 or 2"
                  returnKeyType="done"
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalBtnCancel} onPress={closeAddChildModal}>
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalBtnSave} onPress={handleAddChild}>
                <Text style={styles.modalBtnSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </Modal>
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
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 12,
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  modalDragIndicator: {
    width: 40,
    height: 5,
    backgroundColor: '#DDD',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111',
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 16,
    fontSize: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 24,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
  },
  modalBtnCancelText: {
    color: '#111',
    fontWeight: '700',
    fontSize: 15,
  },
  modalBtnSave: {
    flex: 1,
    backgroundColor: '#196450',
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
  },
  modalBtnSaveText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  }
});
