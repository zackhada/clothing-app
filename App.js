import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  Platform
} from 'react-native';
import { Section } from './src/components/Section';
import { ImagePickerModal } from './src/components/ImagePickerModal';
import { ClothingItemPicker } from './src/components/ClothingItemPicker';
import { ResultDisplay } from './src/components/ResultDisplay';
import { generateTryOnMulti } from './src/services/virtualTryOn';

import api, { getAuthToken, getUserProfile, generateBody } from './src/services/api';
import { CONFIG } from './src/constants/config';

import { NEO_COLORS, NEO_STYLE } from './src/constants/theme';

export default function App() {
  const [selfPhoto, setSelfPhoto] = useState(null);
  const [topPhoto, setTopPhoto] = useState(null);
  const [bottomPhoto, setBottomPhoto] = useState(null);
  const [footwearPhoto, setFootwearPhoto] = useState(null);
  const [resultImage, setResultImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [currentScreen, setCurrentScreen] = useState('home'); // 'home' | 'result' | 'shop' | 'my_outfits' | 'expanded_outfit'

  // Modals
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [showItemPicker, setShowItemPicker] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null); // 'self', 'Topwear', 'Bottomwear', 'Footwear'
  const [pickerAspectRatio, setPickerAspectRatio] = useState([1, 1]);
  const [isGeneratingBody, setIsGeneratingBody] = useState(false);

  // Outfits State
  const [savedOutfits, setSavedOutfits] = useState([]);
  const [selectedOutfit, setSelectedOutfit] = useState(null);
  const [isOutfitSaved, setIsOutfitSaved] = useState(false);

  // Load user profile on mount
  React.useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    const profileImage = await getUserProfile();
    if (profileImage) {
      setSelfPhoto(profileImage);
    }
  };

  const handlePickImage = (category) => {
    setActiveCategory(category);
    if (category === 'self') {
      setPickerAspectRatio([3, 4]); // Tall aspect ratio for self photo
      setShowImagePicker(true);
    } else {
      setShowItemPicker(true);
    }
  };

  const handleImageSelected = async (selected) => {
    let uri = selected;
    // If selected is an object (from ClothingItemPicker), extract the image URL
    if (typeof selected === 'object' && selected !== null && selected.image) {
      if (selected.image.startsWith('http')) {
        uri = selected.image;
      } else {
        uri = `${CONFIG.API_URL}${selected.image}`;
      }
    }

    if (activeCategory === 'self') {
      console.log('Added face photo');
      // Trigger Body Generation
      try {
        setIsGeneratingBody(true);
        setStatusMessage('Generating your virtual model...');
        const generatedBodyUrl = await generateBody(uri);
        setSelfPhoto(generatedBodyUrl);
        setStatusMessage('');
      } catch (error) {
        Alert.alert('Generation Failed', 'Could not generate body from face. Please try again.');
        console.error(error);
      } finally {
        setIsGeneratingBody(false);
      }
    }
    else if (activeCategory === 'Topwear') {
      console.log('Added top');
      setTopPhoto(uri);
    }
    else if (activeCategory === 'Bottomwear') {
      console.log('Added bottom');
      setBottomPhoto(uri);
    }
    else if (activeCategory === 'Footwear') {
      console.log('Added footwear');
      setFootwearPhoto(uri);
    }
  };

  const handleGenerate = async () => {
    console.log('Clicked generate outfit');
    if (!selfPhoto || !topPhoto) {
      Alert.alert('Missing Info', 'Please upload a photo of yourself and a top.');
      return;
    }

    setLoading(true);
    setResultImage(null);
    setIsOutfitSaved(false);
    setErrorMessage('');
    setStatusMessage('Starting generation...');

    try {
      setStatusMessage('Generating Outfit...');
      // Use the new multi-image generation (Nano Banana API)
      const result = await generateTryOnMulti(selfPhoto, topPhoto, bottomPhoto, footwearPhoto);

      setResultImage(result);
      setStatusMessage('Done!');
      setCurrentScreen('result');
    } catch (error) {
      console.error(error);
      setErrorMessage(error.message);
      Alert.alert('Generation Failed', error.message);
      setStatusMessage('');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOutfit = async () => {
    if (!resultImage || isOutfitSaved) return;

    try {
      setStatusMessage('Saving outfit...');
      const response = await api.post('/api/user/outfits', {
        image: resultImage
      });

      // Axios throws on non-2xx status, so we don't need to check response.ok manually
      // unless validateStatus is configured otherwise.

      setIsOutfitSaved(true);
    } catch (error) {
      console.error('Error saving outfit:', error);
      Alert.alert('Error', 'Could not save outfit.');
    } finally {
      setStatusMessage('');
    }
  };

  const loadSavedOutfits = async () => {
    try {
      const response = await api.get('/api/user/outfits');
      setSavedOutfits(response.data);
    } catch (error) {
      console.error('Error loading outfits:', error);
    }
  };

  const handleOpenMyOutfits = () => {
    loadSavedOutfits();
    setCurrentScreen('my_outfits');
  };

  const handleOutfitClick = (outfit) => {
    setSelectedOutfit(outfit);
    setCurrentScreen('expanded_outfit');
  };

  const handleDeleteOutfit = async () => {
    if (!selectedOutfit) return;

    try {
      await api.delete(`/api/user/outfits/${selectedOutfit.id}`);
      Alert.alert('Success', 'Outfit deleted.');
      loadSavedOutfits(); // Reload list
      setCurrentScreen('my_outfits');
    } catch (error) {
      console.error('Error deleting outfit:', error);
      Alert.alert('Error', 'Could not delete outfit.');
    }
  };

  if (currentScreen === 'result') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>YOUR OUTFIT</Text>
          </View>

          <View style={styles.resultContainer}>
            <ResultDisplay imageUri={resultImage} />
          </View>

          <TouchableOpacity
            style={[styles.generateButton, { marginTop: 20, opacity: isOutfitSaved ? 0.7 : 1 }]}
            onPress={handleSaveOutfit}
            disabled={isOutfitSaved}
          >
            <Text style={styles.generateText}>
              {isOutfitSaved ? 'SAVED' : 'SAVE TO OUTFITS'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.generateButton, { marginTop: 10, backgroundColor: '#E5E7EB' }]}
            onPress={() => setCurrentScreen('home')}
          >
            <Text style={[styles.generateText, { color: '#374151' }]}>BACK TO CLOSET</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'my_outfits') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={[styles.header, { alignItems: 'flex-start' }]}>
            <Text style={styles.headerTitle}>MY OUTFITS</Text>
          </View>

          <View style={styles.outfitsGrid}>
            {savedOutfits.map((outfit) => (
              <TouchableOpacity
                key={outfit.id}
                style={styles.outfitCard}
                onPress={() => handleOutfitClick(outfit)}
              >
                <Image source={{ uri: outfit.image_url }} style={styles.outfitImage} />
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.generateButton, { marginTop: 20 }]}
            onPress={() => setCurrentScreen('home')}
          >
            <Text style={styles.generateText}>BACK TO HOME</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'expanded_outfit' && selectedOutfit) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.fullScreenContainer}>
          <ScrollView
            maximumZoomScale={4}
            minimumZoomScale={1}
            centerContent={true}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            style={{ width: '100%', height: '100%' }}
            contentContainerStyle={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
          >
            <Image
              source={{ uri: selectedOutfit.image_url }}
              style={[styles.fullScreenImage, { width: '100%', height: '100%' }]}
              resizeMode="contain"
            />
          </ScrollView>

          <View style={styles.expandedButtonsContainer}>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: '#EF4444', marginRight: 15 }, NEO_STYLE]}
              onPress={handleDeleteOutfit}
            >
              <Text style={[styles.closeButtonText, { color: 'white' }]}>DELETE</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: NEO_COLORS.white }, NEO_STYLE]}
              onPress={() => setCurrentScreen('my_outfits')}
            >
              <Text style={styles.closeButtonText}>BACK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>VIRTUAL TRY-ON</Text>
          <TouchableOpacity onPress={handleOpenMyOutfits} style={styles.headerButton}>
            <Text style={styles.headerButtonText}>MY OUTFITS</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.mainLayout}>
          {/* Left Column: Tall User Photo */}
          <View style={styles.leftColumn}>
            <View style={[styles.sectionContainer, styles.tallContainer]}>
              <Text style={styles.headerTitle}>YOUR MODEL</Text>

              <TouchableOpacity
                style={styles.tallPreviewBox}
                onPress={() => handlePickImage('self')}
                disabled={isGeneratingBody}
              >
                {isGeneratingBody ? (
                  <View style={styles.loadingOverlay}>
                    <ActivityIndicator color={NEO_COLORS.primary} size="large" />
                    <Text style={styles.loadingText}>GENERATING BODY...</Text>
                  </View>
                ) : selfPhoto ? (
                  <Image source={{ uri: selfPhoto }} style={styles.userPreviewImage} />
                ) : (
                  <Text style={styles.placeholderText}>UPLOAD FACE</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Right Column: Stacked Square Clothing Items */}
          <View style={styles.rightColumn}>
            <View style={[styles.sectionContainer, styles.squareContainer]}>
              <Text style={styles.headerTitle}>TOP</Text>
              <TouchableOpacity style={styles.squarePreviewBox} onPress={() => handlePickImage('Topwear')}>
                {topPhoto ? (
                  <Image source={{ uri: topPhoto }} style={styles.clothingPreviewImage} />
                ) : (
                  <Text style={styles.placeholderText}>SELECT TOP</Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={[styles.sectionContainer, styles.squareContainer]}>
              <Text style={styles.headerTitle}>BOTTOM</Text>
              <TouchableOpacity style={styles.squarePreviewBox} onPress={() => handlePickImage('Bottomwear')}>
                {bottomPhoto ? (
                  <Image source={{ uri: bottomPhoto }} style={styles.clothingPreviewImage} />
                ) : (
                  <Text style={styles.placeholderText}>SELECT BOTTOM</Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={[styles.sectionContainer, styles.squareContainer]}>
              <Text style={styles.headerTitle}>FOOTWEAR</Text>
              <TouchableOpacity style={styles.squarePreviewBox} onPress={() => handlePickImage('Footwear')}>
                {footwearPhoto ? (
                  <Image source={{ uri: footwearPhoto }} style={styles.clothingPreviewImage} />
                ) : (
                  <Text style={styles.placeholderText}>SELECT FOOTWEAR</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.generateButton, loading && styles.disabledButton]}
          onPress={handleGenerate}
          disabled={loading}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#000" style={{ marginRight: 10 }} />
              <Text style={styles.generateText}>{statusMessage}</Text>
            </View>
          ) : (
            <Text style={styles.generateText}>GENERATE OUTFIT</Text>
          )}
        </TouchableOpacity>

        {errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>ERROR: {errorMessage}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Modals */}
      <ImagePickerModal
        visible={showImagePicker}
        onClose={() => setShowImagePicker(false)}
        onImageSelected={handleImageSelected}
        aspectRatio={pickerAspectRatio}
      />

      <ClothingItemPicker
        visible={showItemPicker}
        category={activeCategory}
        onClose={() => setShowItemPicker(false)}
        onItemSelected={handleImageSelected}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NEO_COLORS.bg,
  },
  scrollContent: {
    padding: 10,
  },
  header: {
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: NEO_COLORS.white,
    ...NEO_STYLE,
  },
  headerTitle: {
    fontSize: 18, // Reduced from 24 to fit better in sections
    fontWeight: '900',
    color: NEO_COLORS.text,
    textTransform: 'uppercase',
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: NEO_COLORS.text,
    marginTop: 5,
  },
  mainLayout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    alignItems: 'stretch', // Ensure equal height
  },
  leftColumn: {
    flex: 1.5, // Wider to maintain aspect ratio
    marginRight: 10,
  },
  rightColumn: {
    flex: 1,
    marginLeft: 0,
    justifyContent: 'space-between',
    gap: 10, // Add spacing between items
  },
  placeholderText: {
    fontWeight: 'bold',
    color: '#9CA3AF',
    fontSize: 12,
    textAlign: 'center', // Center text
    paddingHorizontal: 5,
  },
  sectionContainer: {
    backgroundColor: NEO_COLORS.white,
    padding: 10,
    marginBottom: 0,
    ...NEO_STYLE,
    justifyContent: 'space-between', // Distribute space
  },
  tallContainer: {
    flex: 1,
    // paddingBottom: 0 removed to match other sections
  },
  squareContainer: {
    // Height determined by content
  },
  tallPreviewBox: {
    flex: 1, // Fill available height
    width: '100%',
    marginTop: 10, // Add spacing to match right column
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    ...NEO_STYLE,
    borderStyle: 'dashed',
    borderWidth: 2,
  },
  squarePreviewBox: {
    aspectRatio: 1,
    width: '100%',
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    ...NEO_STYLE,
    borderStyle: 'dashed',
    borderWidth: 2,
  },
  userPreviewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  clothingPreviewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  generateButton: {
    backgroundColor: NEO_COLORS.secondary,
    paddingVertical: 20,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
    ...NEO_STYLE,
    shadowOffset: { width: 6, height: 6 },
  },
  disabledButton: {
    backgroundColor: '#E5E7EB',
    borderColor: '#9CA3AF',
  },
  generateText: {
    color: NEO_COLORS.text,
    fontSize: 24,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorBox: {
    backgroundColor: '#FECACA',
    padding: 15,
    marginBottom: 20,
    ...NEO_STYLE,
    borderColor: '#EF4444',
  },
  errorText: {
    color: '#B91C1C',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  resultContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: NEO_COLORS.white,
    ...NEO_STYLE,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 10,
    fontWeight: 'bold',
    color: NEO_COLORS.text,
  },
  headerButton: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    backgroundColor: NEO_COLORS.secondary,
    borderWidth: 3,
    borderColor: '#000000',
    // Removed ...NEO_STYLE to remove shadow
  },
  headerButtonText: {
    fontSize: 12,
    fontWeight: '900',
    color: NEO_COLORS.text,
    textTransform: 'uppercase',
  },
  outfitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: 5,
  },
  outfitCard: {
    width: '48%',
    aspectRatio: 3 / 4,
    marginBottom: 15,
    backgroundColor: NEO_COLORS.white,
    ...NEO_STYLE,
    padding: 5,
  },
  outfitImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: '100%',
    height: '85%',
  },
  expandedButtonsContainer: {
    position: 'absolute',
    bottom: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  closeButton: {
    paddingHorizontal: 25, // Less padding horizontal
    paddingVertical: 15,
    ...NEO_STYLE, // Apply Neo Brutalism
  },
  closeButtonText: {
    fontWeight: '900', // Black font weight
    fontSize: 16,
    textTransform: 'uppercase',
    color: NEO_COLORS.text,
  },
});
