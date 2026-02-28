import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

export const getMimeType = (uri) => {
    if (uri.startsWith('data:')) {
        const match = uri.match(/^data:([^;]+);/);
        return match ? match[1] : 'image/jpeg';
    }
    const ext = uri.toLowerCase().split('.').pop().split('?')[0];
    const mimeTypes = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp',
    };
    return mimeTypes[ext] || 'image/jpeg';
};

export const imageToBase64 = async (uri) => {
    try {
        if (Platform.OS === 'web') {
            if (uri.startsWith('data:')) {
                return { base64: uri.split(',')[1], mimeType: getMimeType(uri) };
            } else {
                const response = await fetch(uri);
                const blob = await response.blob();
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        const base64 = reader.result.split(',')[1];
                        resolve({ base64, mimeType: blob.type || getMimeType(uri) });
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
            }
        } else {
            let uriToRead = uri;

            // Check if it's a remote URL (http/https)
            if (uri.startsWith('http://') || uri.startsWith('https://')) {
                const filename = uri.split('/').pop();
                const fileUri = FileSystem.cacheDirectory + filename;

                // Download the file
                const downloadRes = await FileSystem.downloadAsync(uri, fileUri);
                uriToRead = downloadRes.uri;
            } else {
                // Decode URI to handle spaces or special characters for local files
                uriToRead = decodeURIComponent(uri);
            }

            const base64 = await FileSystem.readAsStringAsync(uriToRead, {
                encoding: FileSystem.EncodingType.Base64,
            });
            return { base64, mimeType: getMimeType(uriToRead) };
        }
    } catch (error) {
        console.error('Error converting image to base64:', error);
        throw new Error(`Image conversion failed: ${error.message}`);
    }
};
