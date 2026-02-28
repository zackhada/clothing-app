import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NEO_COLORS, NEO_STYLE } from '../constants/theme';

export const NeoLoader = ({ size = 'large', color = NEO_COLORS.text, style }) => {
    return (
        <View style={[styles.container, style]}>
            <ActivityIndicator size={size} color={color} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
    }
});
