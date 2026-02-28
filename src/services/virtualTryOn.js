import api from './api';
import { imageToBase64 } from '../utils/imageUtils';

export const generateTryOnMulti = async (personPhotoUri, topPhotoUri, bottomPhotoUri, footwearPhotoUri) => {
    const personImage = await imageToBase64(personPhotoUri);
    const topImage = topPhotoUri ? await imageToBase64(topPhotoUri) : null;
    const bottomImage = bottomPhotoUri ? await imageToBase64(bottomPhotoUri) : null;
    const footwearImage = footwearPhotoUri ? await imageToBase64(footwearPhotoUri) : null;

    if (!personImage) {
        throw new Error('Person image is required');
    }

    try {
        const response = await api.post('/api/virtual-try-on-multi', {
            personImage: personImage.base64,
            topImage: topImage?.base64,
            bottomImage: bottomImage?.base64,
            footwearImage: footwearImage?.base64
        });

        const data = response.data;

        if (!data.image) {
            throw new Error('No image generated');
        }

        return `data:${data.mimeType || 'image/jpeg'};base64,${data.image}`;
    } catch (error) {
        console.error('Virtual Try-On Error:', error);
        // Extract error message from axios error response if available
        const errorMessage = error.response?.data?.error || error.message || 'Virtual try-on failed';
        throw new Error(errorMessage);
    }
};
