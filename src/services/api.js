import axios from 'axios';
import { CONFIG } from '../constants/config';
import { imageToBase64 } from '../utils/imageUtils';

const api = axios.create({
    baseURL: CONFIG.API_URL,
    timeout: 120000,
});

// Dynamic URL Selection
let urlCheckPromise = null;

const getBestUrl = async () => {
    if (urlCheckPromise) return urlCheckPromise;

    console.log('Checking API URLs:', CONFIG.API_URLS);

    const checkUrl = async (url) => {
        try {
            await axios.get(`${url}/health`, { timeout: 2000 });
            console.log(`Connected to ${url}`);
            return url;
        } catch (e) {
            throw e;
        }
    };

    // Race the URLs
    urlCheckPromise = Promise.any(CONFIG.API_URLS.map(checkUrl))
        .then((bestUrl) => {
            console.log(`Setting API Base URL to: ${bestUrl}`);
            api.defaults.baseURL = bestUrl;
            return bestUrl;
        })
        .catch(() => {
            console.warn('All API URLs failed. Using default.');
            return CONFIG.API_URL;
        });

    return urlCheckPromise;
};

// Ensure URL is checked before every request
api.interceptors.request.use(async (config) => {
    if (!urlCheckPromise) {
        await getBestUrl();
    } else {
        await urlCheckPromise;
    }
    // Update config.baseURL in case it was set after instance creation
    config.baseURL = api.defaults.baseURL;
    return config;
});

export const fetchArticleTypes = async (category) => {
    try {
        const response = await api.get('/api/article-types', {
            params: { category }
        });
        return response.data || [];
    } catch (error) {
        console.error('Error fetching article types:', error);
        return [];
    }
};

export const fetchItems = async (articleType, limit = 50) => {
    try {
        const response = await api.get(`/api/items/${encodeURIComponent(articleType)}`, {
            params: { limit },
        });
        return response.data || [];
    } catch (error) {
        console.error('Error fetching items:', error);
        return [];
    }
};

export const getAuthToken = async () => {
    try {
        const response = await api.get('/api/auth-token');
        return response.data.token;
    } catch (error) {
        console.error('Error fetching auth token:', error);
        throw new Error('Authentication failed. Ensure server is running.');
    }
};

export const getUserProfile = async () => {
    try {
        const response = await api.get('/api/user/profile');
        return response.data.image;
    } catch (error) {
        console.error('Error fetching user profile:', error);
        return null;
    }
};

export const generateBody = async (faceImageUri) => {
    const faceImage = await imageToBase64(faceImageUri);
    if (!faceImage) throw new Error('Failed to process face image');

    const response = await api.post('/api/user/generate-body', {
        faceImage: faceImage.base64,
        mimeType: faceImage.mimeType
    });
    return response.data.image;
};

export const uploadUserItem = async (imageUri, category) => {
    const image = await imageToBase64(imageUri);
    if (!image) throw new Error('Failed to process image');

    const response = await api.post('/api/user/closet/upload', {
        image: image.base64,
        category
    });
    return response.data;
};

export const getUserCloset = async (category) => {
    try {
        const response = await api.get(`/api/user/closet/${category}`);
        return response.data || [];
    } catch (error) {
        console.error('Error fetching user closet:', error);
        return [];
    }
};

export const addExternalClosetItem = async (imageUrl, category, link, name) => {
    try {
        const response = await api.post('/api/user/closet/add-external', {
            imageUrl,
            category,
            link,
            name
        });
        return response.data;
    } catch (error) {
        console.error('Error adding external item:', error);
        throw error;
    }
};

export const deleteUserItem = async (itemId) => {
    try {
        const response = await api.delete(`/api/user/closet/${itemId}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting user item:', error);
        throw error;
    }
};

export const searchShop = async (query, start = 1, gender = null, clothingOnly = false, signal = null) => {
    try {
        const response = await api.get('/api/shop/search', {
            params: {
                q: query,
                start,
                gender,
                clothingOnly
            },
            signal // Pass AbortSignal to axios
        });
        return response.data || { results: [] };
    } catch (error) {
        if (axios.isCancel(error)) {
            console.log('Request canceled:', error.message);
            throw error; // Re-throw to be handled by caller
        }
        console.error('Error searching shop:', error);
        throw error;
    }
};

export default api;
