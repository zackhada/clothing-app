import { Platform } from 'react-native';
import { GOOGLE_CLOUD_PROJECT_ID, GOOGLE_CLOUD_REGION, GEMINI_API_KEY } from '@env';

const API_URL_LOCAL = 'http://localhost:3001';
const API_URL_OLD = 'http://192.168.0.100:3001';
const API_URL_NEW = 'http://192.168.0.76:3001';

export const CONFIG = {
    API_URLS: [API_URL_NEW, API_URL_LOCAL, API_URL_OLD],
    // Default fallback
    API_URL: API_URL_NEW, // Prefer the network IP for device compatibility
    GOOGLE_CLOUD: {
        PROJECT_ID: GOOGLE_CLOUD_PROJECT_ID,
        REGION: GOOGLE_CLOUD_REGION || 'us-central1',
        API_KEY: GEMINI_API_KEY,
    },
};
