import { useState } from 'react';
import { Platform,  View, Text, ScrollView, Alert, Image, TouchableOpacity, StyleSheet  } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../constants/colors';
import { analyzeDysgraphia } from '../../services/scoring/dysgraphia';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export default function DysgraphiaScreen() {
  const [activeTab, setActiveTab] = useState<'canvas' | 'upload'>('upload');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, setLatestResult } = useAppStore();

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert('Permission Refused', "You've refused to allow this app to access your camera!");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const handleSubmit = async () => {
    if (activeTab === 'upload' && !imageUri) {
      Alert.alert('Error', 'Please upload or take a photo of the handwriting sample first.');
      return;
    }
    if (!user) {
      Alert.alert('Error', 'You must be logged in to save results.');
      return;
    }
    setIsAnalyzing(true);
    try {
      const result = analyzeDysgraphia(activeTab);
      setLatestResult(result);
      router.replace({ pathname: '/results/[disorder]', params: { disorder: 'dysgraphia' } } as any);
    } catch (error: any) {
      Alert.alert('Analysis Failed', error.message);
      setIsAnalyzing(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Nav header — matches dyslexia pattern */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>Dysgraphia Check</Text>
          <View style={styles.navSpacer} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120 }}
        showsVerticalScrollIndicator={true}
        style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      >
        {/* Section heading */}
        <View style={{ marginTop: 16, marginBottom: 20 }}>
          <Text style={styles.sectionTitle}>Handwriting Analysis</Text>
          <Text style={styles.sectionSubtitle}>Upload or draw a sample to begin screening</Text>
        </View>

        {/* Info banner — dashboard giftBanner style */}
        <View style={styles.infoBanner}>
          <MaterialCommunityIcons name="information-outline" size={18} color="#196450" />
          <Text style={styles.infoBannerText}>
            Ask your child to write 3–4 sentences on lined paper for the most accurate result.
          </Text>
        </View>

        {/* Tab switcher */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'upload' && styles.tabActive]}
            onPress={() => setActiveTab('upload')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="camera-outline"
              size={16}
              color={activeTab === 'upload' ? '#FFFFFF' : '#888'}
            />
            <Text style={[styles.tabText, activeTab === 'upload' && styles.tabTextActive]}>
              Upload Photo
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'canvas' && styles.tabActive]}
            onPress={() => setActiveTab('canvas')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="pencil-outline"
              size={16}
              color={activeTab === 'canvas' ? '#FFFFFF' : '#888'}
            />
            <Text style={[styles.tabText, activeTab === 'canvas' && styles.tabTextActive]}>
              Draw
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content card — shadow + inner pattern */}
        <View style={{ marginBottom: 20 }}>
          <View style={styles.cardShadow}>
            <View style={styles.cardInner}>

              {/* Card header */}
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderIcon}>
                  <MaterialCommunityIcons
                    name={activeTab === 'upload' ? 'image-outline' : 'draw'}
                    size={22}
                    color="#EF6C00"
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.cardHeaderTitle}>
                    {activeTab === 'upload' ? 'Upload Handwriting Sample' : 'Draw on Canvas'}
                  </Text>
                  <Text style={styles.cardHeaderSub}>
                    {activeTab === 'upload' ? 'Camera or gallery' : 'Write the prompt below'}
                  </Text>
                </View>
              </View>

              {/* Upload tab */}
              {activeTab === 'upload' ? (
                <View style={styles.cardBody}>
                  {imageUri ? (
                    <View style={{ position: 'relative' }}>
                      <Image
                        source={{ uri: imageUri }}
                        style={styles.previewImage}
                        resizeMode="contain"
                      />
                      <TouchableOpacity
                        style={styles.removeImageBtn}
                        onPress={() => setImageUri(null)}
                      >
                        <Ionicons name="close" size={16} color="#333" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.uploadPlaceholder}>
                      <View style={styles.uploadIconCircle}>
                        <MaterialCommunityIcons name="camera-plus-outline" size={32} color="#EF6C00" />
                      </View>
                      <Text style={styles.uploadTitle}>No sample yet</Text>
                      <Text style={styles.uploadSubtitle}>
                        Take a clear, well-lit photo of the handwriting on lined paper.
                      </Text>
                      <View style={styles.uploadBtnRow}>
                        <TouchableOpacity style={styles.uploadBtnOutline} onPress={takePhoto} activeOpacity={0.8}>
                          <Ionicons name="camera-outline" size={16} color="#196450" />
                          <Text style={styles.uploadBtnOutlineText}>Camera</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.uploadBtnFilled} onPress={pickImage} activeOpacity={0.8}>
                          <Ionicons name="images-outline" size={16} color="#FFFFFF" />
                          <Text style={styles.uploadBtnFilledText}>Gallery</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              ) : (
                /* Canvas tab */
                <View style={styles.cardBody}>
                  <View style={styles.canvas}>
                    {/* Lined paper lines */}
                    {[40, 55, 70, 85].map(pct => (
                      <View
                        key={pct}
                        style={[styles.canvasLine, { top: `${pct}%` as any }]}
                      />
                    ))}
                    <View style={styles.canvasPrompt}>
                      <Text style={styles.canvasPromptLabel}>Write this sentence:</Text>
                      <Text style={styles.canvasPromptText}>"The quick brown fox"</Text>
                    </View>
                    <View style={styles.canvasSurfaceNote}>
                      <MaterialCommunityIcons name="gesture-tap" size={20} color="#BDBDBD" />
                      <Text style={styles.canvasSurfaceText}>Touch drawing canvas surface</Text>
                    </View>
                  </View>
                </View>
              )}

            </View>
          </View>
        </View>

        {/* Steps tip — same as exercises tip banner */}
        <View style={styles.tipBanner}>
          <MaterialCommunityIcons name="star-four-points-outline" size={16} color="#196450" />
          <Text style={styles.tipText}>
            For best results, ensure the handwriting is on lined paper with consistent lighting and no blur.
          </Text>
        </View>

        {/* Analyse button — matches tests/exercises CTA */}
        <View style={styles.cardShadow}>
          <TouchableOpacity
            style={[styles.ctaButton, isAnalyzing && styles.ctaButtonDisabled]}
            onPress={handleSubmit}
            activeOpacity={0.85}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <Text style={styles.ctaButtonText}>Analysing Sample...</Text>
            ) : (
              <>
                <MaterialCommunityIcons name="magnify-scan" size={20} color="#FFFFFF" />
                <Text style={styles.ctaButtonText}>Analyze Sample</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Cancel — ghost */}
        <TouchableOpacity onPress={() => router.back()} style={styles.cancelBtn} activeOpacity={0.7}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // ── Nav header ────────────────────────────────────────────────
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

  // ── Section heading ───────────────────────────────────────────
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#333',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },

  // ── Info banner ───────────────────────────────────────────────
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9F6',
    borderWidth: 1,
    borderColor: '#C8E6C9',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 10,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#196450',
    lineHeight: 18,
  },

  // ── Tab switcher ──────────────────────────────────────────────
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F0F0F0',
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 11,
    gap: 6,
  },
  tabActive: {
    backgroundColor: '#196450',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#888',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },

  // ── Card shell ────────────────────────────────────────────────
  cardShadow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 12,
  },
  cardInner: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },

  // ── Card header ───────────────────────────────────────────────
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F3F3',
  },
  cardHeaderIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFF3E0',
    borderWidth: 2,
    borderColor: '#FFE0B2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    letterSpacing: -0.2,
  },
  cardHeaderSub: {
    fontSize: 12,
    color: '#888',
    fontWeight: '500',
    marginTop: 3,
  },

  // ── Card body ─────────────────────────────────────────────────
  cardBody: {
    padding: 20,
  },

  // ── Upload placeholder ────────────────────────────────────────
  uploadPlaceholder: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  uploadIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFF3E0',
    borderWidth: 2,
    borderColor: '#FFE0B2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  uploadTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  uploadSubtitle: {
    fontSize: 13,
    color: '#888',
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  uploadBtnRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  uploadBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#196450',
  },
  uploadBtnOutlineText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#196450',
  },
  uploadBtnFilled: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#196450',
  },
  uploadBtnFilledText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // ── Image preview ─────────────────────────────────────────────
  previewImage: {
    width: '100%',
    height: 240,
    borderRadius: 14,
  },
  removeImageBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },

  // ── Canvas ────────────────────────────────────────────────────
  canvas: {
    height: 280,
    backgroundColor: '#FDFFFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8E8E8',
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvasLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#BFDBFE',
  },
  canvasPrompt: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    zIndex: 10,
  },
  canvasPromptLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  canvasPromptText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  canvasSurfaceNote: {
    position: 'absolute',
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  canvasSurfaceText: {
    fontSize: 12,
    color: '#BDBDBD',
    fontWeight: '500',
  },

  // ── Tip banner ────────────────────────────────────────────────
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9F6',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 8,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#196450',
    lineHeight: 18,
  },

  // ── CTA button ────────────────────────────────────────────────
  ctaButton: {
    backgroundColor: '#196450',
    borderRadius: 20,
    width: '100%',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  ctaButtonDisabled: {
    opacity: 0.6,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  // ── Cancel ────────────────────────────────────────────────────
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 18,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#888',
  },
});
