import React, { useState } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    TextInput,
    StyleSheet,
    Platform,
    Alert
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { NEO_COLORS, NEO_STYLE } from '../constants/theme';

export const ImagePickerModal = ({ visible, onClose, onImageSelected, aspectRatio = [1, 1] }) => {
    const [urlInput, setUrlInput] = useState('');

    const pickFromLibrary = async () => {
        console.log('pickFromLibrary started');
        if (Platform.OS === 'web') {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.style.display = 'none'; // Hide it
            document.body.appendChild(input); // Append to body

            input.onchange = (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (event) => onImageSelected(event.target.result);
                    reader.readAsDataURL(file);
                }
                document.body.removeChild(input); // Clean up
            };
            input.click();
        } else {
            try {
                console.log('Requesting permissions...');
                const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                console.log('Permission status:', status);

                if (status !== 'granted') {
                    Alert.alert('Permission needed', 'Camera roll permission is required');
                    return;
                }

                console.log('Launching image picker...');
                const result = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ['images'], // Updated for Expo SDK 54 compatibility
                    allowsEditing: true,
                    aspect: aspectRatio,
                    quality: 0.8,
                });
                console.log('Picker result:', result.canceled ? 'canceled' : 'success');

                if (!result.canceled) {
                    onImageSelected(result.assets[0].uri);
                }
            } catch (error) {
                console.error('ImagePicker Error:', error);
                Alert.alert('Error', 'Failed to open image picker: ' + error.message);
            }
        }
        onClose();
    };

    const loadFromUrl = async () => {
        if (!urlInput.trim()) return;

        try {
            if (Platform.OS === 'web') {
                onImageSelected(urlInput.trim());
            } else {
                const filename = FileSystem.cacheDirectory + 'temp_image.jpg';
                const { uri } = await FileSystem.downloadAsync(urlInput.trim(), filename);
                onImageSelected(uri);
            }
            onClose();
        } catch (error) {
            Alert.alert('Error', 'Failed to load image from URL');
        }
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Add Image</Text>

                    <TouchableOpacity style={styles.button} onPress={pickFromLibrary}>
                        <Text style={styles.buttonText}>Choose from Library</Text>
                    </TouchableOpacity>

                    <Text style={styles.orText}>OR</Text>

                    <TextInput
                        style={styles.input}
                        placeholder="Paste Image URL"
                        value={urlInput}
                        onChangeText={setUrlInput}
                        autoCapitalize="none"
                    />

                    <View style={styles.row}>
                        <TouchableOpacity style={[styles.smallButton, styles.cancelButton]} onPress={onClose}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.smallButton, styles.confirmButton]} onPress={loadFromUrl}>
                            <Text style={styles.confirmText}>Load URL</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};



const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
        width: '85%',
        backgroundColor: NEO_COLORS.white,
        padding: 20,
        alignItems: 'center',
        ...NEO_STYLE,
        borderRadius: 0,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '900',
        marginBottom: 20,
        color: NEO_COLORS.text,
        textTransform: 'uppercase',
    },
    button: {
        backgroundColor: NEO_COLORS.primary,
        paddingVertical: 16, // Increased for better touch target
        paddingHorizontal: 24,
        width: '100%',
        alignItems: 'center',
        ...NEO_STYLE,
        borderRadius: 0,
    },
    buttonText: {
        color: NEO_COLORS.text,
        fontSize: 16,
        fontWeight: '900',
        textTransform: 'uppercase',
    },
    orText: {
        marginVertical: 16,
        color: NEO_COLORS.text,
        fontWeight: 'bold',
    },
    input: {
        width: '100%',
        borderWidth: 3,
        borderColor: '#000',
        borderRadius: 0,
        padding: 12,
        marginBottom: 20,
        backgroundColor: NEO_COLORS.white,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
    },
    smallButton: {
        flex: 1,
        padding: 16, // Increased for better touch target
        alignItems: 'center',
        marginHorizontal: 5,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    cancelButton: {
        backgroundColor: NEO_COLORS.white,
    },
    confirmButton: {
        backgroundColor: NEO_COLORS.success,
    },
    cancelText: {
        color: NEO_COLORS.text,
        fontWeight: '900',
        textTransform: 'uppercase',
    },
    confirmText: {
        color: NEO_COLORS.text,
        fontWeight: '900',
        textTransform: 'uppercase',
    },
});
