import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

export const ResultDisplay = ({ imageUri }) => {
    if (!imageUri) return null;

    return (
        <View style={styles.container}>
            <Image source={{ uri: imageUri }} style={styles.image} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 32,
        alignItems: 'center',
        width: '100%',
    },
    image: {
        width: '100%',
        aspectRatio: 0.75, // 3:4 Aspect Ratio for upright rectangle
        resizeMode: 'contain',
    },
});
