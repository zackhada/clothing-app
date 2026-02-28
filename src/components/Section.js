import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export const Section = ({ title, children, hint }) => (
    <View style={styles.section}>
        <Text style={styles.title}>{title}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
        {children}
    </View>
);

const styles = StyleSheet.create({
    section: {
        marginBottom: 24,
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 8,
        color: '#1a1a1a',
    },
    hint: {
        fontSize: 14,
        color: '#666',
        marginBottom: 12,
    },
});
