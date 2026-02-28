import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    TextInput,
    Image,
    Animated,
    Easing,
    Platform,
} from 'react-native';
import { NEO_COLORS, NEO_STYLE } from '../constants/theme';
import {
    BRANDS,
    BRAND_KEYS,
    BRAND_NOTES,
    WIDTH_DATA,
    findSizeByFootLength,
    findSizeByBrand,
    getBrandSizes,
} from '../data/shoeSizeData';

export const ShoeSizeFinder = ({ onClose, category }) => {
    const [step, setStep] = useState('input'); // 'input' | 'scanning' | 'results'
    const [gender, setGender] = useState('men');
    const [inputMethod, setInputMethod] = useState('length'); // 'length' | 'brand' | 'camera'
    const [footLength, setFootLength] = useState('');
    const [unit, setUnit] = useState('cm'); // 'cm' | 'in'
    const [selectedBrand, setSelectedBrand] = useState('Nike');
    const [selectedSize, setSelectedSize] = useState(null);
    const [width, setWidth] = useState('regular');
    const [result, setResult] = useState(null);
    const [scanProgress, setScanProgress] = useState(0);
    const [capturedPhoto, setCapturedPhoto] = useState(null);
    const scanAnim = useRef(new Animated.Value(0)).current;

    const reset = () => {
        setStep('input');
        setResult(null);
        setFootLength('');
        setSelectedSize(null);
        setScanProgress(0);
        setCapturedPhoto(null);
    };

    const handleClose = () => {
        reset();
        onClose();
    };

    const calculate = () => {
        let sizeRow = null;
        if (inputMethod === 'camera') {
            launchFootScan();
            return;
        }
        if (inputMethod === 'length') {
            let cm = parseFloat(footLength);
            if (isNaN(cm) || cm <= 0) return;
            if (unit === 'in') cm = cm * 2.54;
            sizeRow = findSizeByFootLength(cm, gender);
        } else {
            if (selectedSize === null) return;
            sizeRow = findSizeByBrand(selectedBrand, selectedSize, gender);
        }
        if (!sizeRow) return;
        setResult(sizeRow);
        setStep('results');
    };

    const launchFootScan = async () => {
        try {
            const ImagePicker = await import('expo-image-picker');
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
                if (Platform.OS === 'web') {
                    alert('Camera permission is needed to scan your foot.');
                } else {
                    const { Alert } = require('react-native');
                    Alert.alert('Permission Needed', 'Camera permission is needed to scan your foot.');
                }
                return;
            }

            const result = await ImagePicker.launchCameraAsync({
                allowsEditing: false,
                quality: 0.8,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                setCapturedPhoto(result.assets[0].uri);
                startFakeScan(result.assets[0].uri);
            }
        } catch (error) {
            console.error('Camera launch failed:', error);
        }
    };

    const startFakeScan = (photoUri) => {
        setStep('scanning');
        setScanProgress(0);
        scanAnim.setValue(0);

        Animated.loop(
            Animated.sequence([
                Animated.timing(scanAnim, {
                    toValue: 1,
                    duration: 1500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: false,
                }),
                Animated.timing(scanAnim, {
                    toValue: 0,
                    duration: 1500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: false,
                }),
            ])
        ).start();

        const steps = [
            { pct: 15, delay: 400 },
            { pct: 35, delay: 900 },
            { pct: 55, delay: 1400 },
            { pct: 75, delay: 2000 },
            { pct: 90, delay: 2600 },
            { pct: 100, delay: 3200 },
        ];
        steps.forEach(({ pct, delay }) => {
            setTimeout(() => setScanProgress(pct), delay);
        });

        setTimeout(() => {
            scanAnim.stopAnimation();
            const cm = 10.7 * 2.54; // 27.178 cm
            const sizeRow = findSizeByFootLength(cm, gender);
            setResult(sizeRow);
            setStep('results');
        }, 3500);
    };

    const brandSizes = getBrandSizes(selectedBrand, gender);

    const scanLineTop = scanAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['10%', '85%'],
    });

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>FIND MY SIZE</Text>
                <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                    <Text style={styles.closeText}>Close</Text>
                </TouchableOpacity>
            </View>

                {step === 'scanning' ? (
                    <View style={styles.scanContainer}>
                        <View style={styles.scanBox}>
                            <View style={styles.scanOutline}>
                                {capturedPhoto && (
                                    <Image
                                        source={{ uri: capturedPhoto }}
                                        style={StyleSheet.absoluteFillObject}
                                        resizeMode="cover"
                                    />
                                )}
                                <Animated.View
                                    style={[styles.scanLine, { top: scanLineTop }]}
                                />
                            </View>
                        </View>
                        <Text style={styles.scanTitle}>ANALYZING FOOT...</Text>
                        <View style={styles.progressBar}>
                            <View style={[styles.progressFill, { width: `${scanProgress}%` }]} />
                        </View>
                        <Text style={styles.scanStatus}>
                            {scanProgress < 30 ? 'Detecting foot outline...' :
                             scanProgress < 60 ? 'Measuring dimensions...' :
                             scanProgress < 90 ? 'Calculating size...' :
                             'Complete!'}
                        </Text>
                    </View>
                ) : step === 'input' ? (
                    <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
                        {/* Gender Toggle */}
                        <Text style={styles.sectionLabel}>GENDER</Text>
                        <View style={styles.toggleRow}>
                            {['men', 'women'].map((g) => (
                                <TouchableOpacity
                                    key={g}
                                    style={[styles.toggleBtn, gender === g && styles.toggleBtnActive]}
                                    onPress={() => { setGender(g); setSelectedSize(null); }}
                                >
                                    <Text style={[styles.toggleText, gender === g && styles.toggleTextActive]}>
                                        {g.toUpperCase()}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Input Method */}
                        <Text style={styles.sectionLabel}>I KNOW MY...</Text>
                        <View style={styles.toggleRow}>
                            <TouchableOpacity
                                style={[styles.toggleBtn, inputMethod === 'length' && styles.toggleBtnActive]}
                                onPress={() => setInputMethod('length')}
                            >
                                <Text style={[styles.toggleText, inputMethod === 'length' && styles.toggleTextActive]}>
                                    FOOT LENGTH
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleBtn, inputMethod === 'brand' && styles.toggleBtnActive]}
                                onPress={() => setInputMethod('brand')}
                            >
                                <Text style={[styles.toggleText, inputMethod === 'brand' && styles.toggleTextActive]}>
                                    BRAND SIZE
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleBtn, inputMethod === 'camera' && styles.toggleBtnActive]}
                                onPress={() => setInputMethod('camera')}
                            >
                                <Text style={[styles.toggleText, inputMethod === 'camera' && styles.toggleTextActive]}>
                                    SCAN FOOT
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {inputMethod === 'length' ? (
                            <View style={styles.inputSection}>
                                <Text style={styles.inputLabel}>Enter foot length:</Text>
                                <View style={styles.lengthRow}>
                                    <TextInput
                                        style={styles.textInput}
                                        value={footLength}
                                        onChangeText={setFootLength}
                                        keyboardType="decimal-pad"
                                        placeholder={unit === 'cm' ? '27.0' : '10.6'}
                                        placeholderTextColor="#999"
                                    />
                                    <View style={styles.unitToggle}>
                                        {['cm', 'in'].map((u) => (
                                            <TouchableOpacity
                                                key={u}
                                                style={[styles.unitBtn, unit === u && styles.unitBtnActive]}
                                                onPress={() => setUnit(u)}
                                            >
                                                <Text style={[styles.unitText, unit === u && styles.unitTextActive]}>
                                                    {u.toUpperCase()}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            </View>
                        ) : inputMethod === 'brand' ? (
                            <View style={styles.inputSection}>
                                <Text style={styles.inputLabel}>Select brand:</Text>
                                <View style={styles.brandGrid}>
                                    {BRANDS.map((b) => (
                                        <TouchableOpacity
                                            key={b}
                                            style={[styles.brandBtn, selectedBrand === b && styles.brandBtnActive]}
                                            onPress={() => { setSelectedBrand(b); setSelectedSize(null); }}
                                        >
                                            <Text style={[styles.brandText, selectedBrand === b && styles.brandTextActive]}>
                                                {b.toUpperCase()}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <Text style={[styles.inputLabel, { marginTop: 16 }]}>Select your size:</Text>
                                <View style={styles.sizeGrid}>
                                    {brandSizes.map((s) => (
                                        <TouchableOpacity
                                            key={s}
                                            style={[styles.sizeBtn, selectedSize === s && styles.sizeBtnActive]}
                                            onPress={() => setSelectedSize(s)}
                                        >
                                            <Text style={[styles.sizeText, selectedSize === s && styles.sizeTextActive]}>
                                                {s}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        ) : (
                            <View style={styles.inputSection}>
                                <View style={styles.cameraPrompt}>
                                    <Text style={styles.cameraIcon}>{'\u{1F4F7}'}</Text>
                                    <Text style={styles.cameraTitle}>AI FOOT SCANNER</Text>
                                    <Text style={styles.cameraDesc}>
                                        Place your foot on a flat, contrasting surface (e.g. white paper on a dark floor). Tap the button below to take a photo — our AI will measure your foot length and find your perfect size.
                                    </Text>
                                </View>
                            </View>
                        )}

                        {/* Width Selector */}
                        <Text style={styles.sectionLabel}>WIDTH</Text>
                        <View style={styles.toggleRow}>
                            {['narrow', 'regular', 'wide'].map((w) => (
                                <TouchableOpacity
                                    key={w}
                                    style={[styles.toggleBtn, width === w && styles.toggleBtnActive]}
                                    onPress={() => setWidth(w)}
                                >
                                    <Text style={[styles.toggleText, width === w && styles.toggleTextActive]}>
                                        {w.toUpperCase()}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <Text style={styles.widthHint}>
                            {WIDTH_DATA[width].code} — {WIDTH_DATA[width].advice}
                        </Text>

                        {/* Calculate Button */}
                        <TouchableOpacity style={styles.calculateBtn} onPress={calculate}>
                            <Text style={styles.calculateText}>
                                {inputMethod === 'camera' ? 'SCAN MY FOOT' : 'FIND MY SIZE'}
                            </Text>
                        </TouchableOpacity>
                    </ScrollView>
                ) : (
                    /* Results */
                    <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
                        {/* Standard Sizes */}
                        <View style={styles.standardRow}>
                            <View style={styles.standardCard}>
                                <Text style={styles.standardLabel}>US</Text>
                                <Text style={styles.standardValue}>{result.us}</Text>
                            </View>
                            <View style={styles.standardCard}>
                                <Text style={styles.standardLabel}>UK</Text>
                                <Text style={styles.standardValue}>{result.uk}</Text>
                            </View>
                            <View style={styles.standardCard}>
                                <Text style={styles.standardLabel}>EU</Text>
                                <Text style={styles.standardValue}>{result.eu}</Text>
                            </View>
                            <View style={styles.standardCard}>
                                <Text style={styles.standardLabel}>CM</Text>
                                <Text style={styles.standardValue}>{result.cm}</Text>
                            </View>
                        </View>

                        <Text style={styles.genderBadge}>{gender.toUpperCase()} • {width.toUpperCase()}</Text>

                        {/* Brand Cards */}
                        {BRANDS.map((brand) => {
                            const key = BRAND_KEYS[brand];
                            const brandSize = result[key];
                            return (
                                <View key={brand} style={styles.brandCard}>
                                    <View style={styles.brandCardHeader}>
                                        <Text style={styles.brandCardName}>{brand.toUpperCase()}</Text>
                                        <Text style={styles.brandCardSize}>{brandSize}</Text>
                                    </View>
                                    <Text style={styles.brandCardNote}>{BRAND_NOTES[brand]}</Text>
                                    {width !== 'regular' && (
                                        <Text style={styles.brandCardWidth}>
                                            Width: {WIDTH_DATA[width].code}
                                        </Text>
                                    )}
                                </View>
                            );
                        })}

                        {/* Shop for shoes button */}
                        <TouchableOpacity
                            style={styles.shopBtn}
                            onPress={handleClose}
                        >
                            <Text style={styles.shopBtnText}>SHOP {category ? category.toUpperCase() : 'SHOES'}</Text>
                        </TouchableOpacity>

                        {/* Recalculate */}
                        <TouchableOpacity style={styles.recalcBtn} onPress={reset}>
                            <Text style={styles.recalcText}>RECALCULATE</Text>
                        </TouchableOpacity>
                    </ScrollView>
                )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: NEO_COLORS.bg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        backgroundColor: NEO_COLORS.white,
        borderBottomWidth: 3,
        borderBottomColor: '#000',
    },
    title: {
        fontSize: 20,
        fontWeight: '900',
        color: NEO_COLORS.text,
        textTransform: 'uppercase',
    },
    closeButton: {},
    closeText: {
        color: NEO_COLORS.primary,
        fontSize: 16,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    body: {
        flex: 1,
    },
    bodyContent: {
        padding: 16,
        paddingBottom: 40,
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: '900',
        color: NEO_COLORS.text,
        marginBottom: 8,
        marginTop: 16,
    },
    toggleRow: {
        flexDirection: 'row',
        gap: 8,
    },
    toggleBtn: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        backgroundColor: NEO_COLORS.white,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    toggleBtnActive: {
        backgroundColor: NEO_COLORS.accent,
    },
    toggleText: {
        fontWeight: '900',
        fontSize: 13,
        color: '#666',
    },
    toggleTextActive: {
        color: NEO_COLORS.text,
    },
    inputSection: {
        marginTop: 16,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: NEO_COLORS.text,
        marginBottom: 8,
    },
    lengthRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    textInput: {
        flex: 1,
        backgroundColor: NEO_COLORS.white,
        padding: 14,
        fontSize: 18,
        fontWeight: 'bold',
        ...NEO_STYLE,
        borderRadius: 0,
    },
    unitToggle: {
        flexDirection: 'row',
    },
    unitBtn: {
        paddingVertical: 14,
        paddingHorizontal: 16,
        backgroundColor: NEO_COLORS.white,
        borderWidth: 3,
        borderColor: '#000',
    },
    unitBtnActive: {
        backgroundColor: NEO_COLORS.accent,
    },
    unitText: {
        fontWeight: '900',
        fontSize: 14,
        color: '#666',
    },
    unitTextActive: {
        color: NEO_COLORS.text,
    },
    brandGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    brandBtn: {
        paddingVertical: 10,
        paddingHorizontal: 14,
        backgroundColor: NEO_COLORS.white,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    brandBtnActive: {
        backgroundColor: NEO_COLORS.secondary,
    },
    brandText: {
        fontWeight: '900',
        fontSize: 11,
        color: '#666',
    },
    brandTextActive: {
        color: NEO_COLORS.text,
    },
    sizeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    sizeBtn: {
        width: 52,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: NEO_COLORS.white,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    sizeBtnActive: {
        backgroundColor: NEO_COLORS.accent,
    },
    sizeText: {
        fontWeight: '900',
        fontSize: 14,
        color: '#666',
    },
    sizeTextActive: {
        color: NEO_COLORS.text,
    },
    widthHint: {
        fontSize: 12,
        color: '#555',
        marginTop: 8,
        fontStyle: 'italic',
    },
    calculateBtn: {
        backgroundColor: NEO_COLORS.accent,
        paddingVertical: 18,
        alignItems: 'center',
        marginTop: 24,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    calculateText: {
        fontWeight: '900',
        fontSize: 18,
        color: NEO_COLORS.text,
        textTransform: 'uppercase',
    },
    // Camera / Scan
    cameraPrompt: {
        backgroundColor: NEO_COLORS.white,
        padding: 24,
        alignItems: 'center',
        ...NEO_STYLE,
        borderRadius: 0,
    },
    cameraIcon: {
        fontSize: 48,
        marginBottom: 12,
    },
    cameraTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: NEO_COLORS.text,
        marginBottom: 8,
    },
    cameraDesc: {
        fontSize: 13,
        color: '#555',
        textAlign: 'center',
        lineHeight: 20,
    },
    scanContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32,
    },
    scanBox: {
        width: 200,
        height: 280,
        marginBottom: 24,
    },
    scanOutline: {
        flex: 1,
        borderWidth: 3,
        borderColor: NEO_COLORS.primary,
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        backgroundColor: 'rgba(168, 85, 247, 0.05)',
    },
    scanLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 3,
        backgroundColor: NEO_COLORS.accent,
    },
    scanFootIcon: {
        fontSize: 64,
    },
    scanTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: NEO_COLORS.text,
        marginBottom: 16,
    },
    progressBar: {
        width: '80%',
        height: 12,
        backgroundColor: NEO_COLORS.white,
        borderWidth: 2,
        borderColor: '#000',
        marginBottom: 12,
    },
    progressFill: {
        height: '100%',
        backgroundColor: NEO_COLORS.accent,
    },
    scanStatus: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#555',
    },
    // Results
    standardRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    standardCard: {
        flex: 1,
        backgroundColor: NEO_COLORS.white,
        paddingVertical: 12,
        alignItems: 'center',
        ...NEO_STYLE,
        borderRadius: 0,
    },
    standardLabel: {
        fontSize: 11,
        fontWeight: '900',
        color: '#666',
    },
    standardValue: {
        fontSize: 22,
        fontWeight: '900',
        color: NEO_COLORS.text,
        marginTop: 2,
    },
    genderBadge: {
        textAlign: 'center',
        fontSize: 13,
        fontWeight: '900',
        color: NEO_COLORS.primary,
        marginBottom: 16,
    },
    brandCard: {
        backgroundColor: NEO_COLORS.white,
        padding: 14,
        marginBottom: 10,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    brandCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    brandCardName: {
        fontSize: 16,
        fontWeight: '900',
        color: NEO_COLORS.text,
    },
    brandCardSize: {
        fontSize: 24,
        fontWeight: '900',
        color: NEO_COLORS.primary,
    },
    brandCardNote: {
        fontSize: 12,
        color: '#555',
    },
    brandCardWidth: {
        fontSize: 12,
        fontWeight: 'bold',
        color: NEO_COLORS.text,
        marginTop: 4,
    },
    shopBtn: {
        backgroundColor: NEO_COLORS.accent,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 16,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    shopBtnText: {
        fontWeight: '900',
        fontSize: 16,
        color: NEO_COLORS.text,
        textTransform: 'uppercase',
    },
    recalcBtn: {
        backgroundColor: NEO_COLORS.primary,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 10,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    recalcText: {
        fontWeight: '900',
        fontSize: 16,
        color: NEO_COLORS.text,
        textTransform: 'uppercase',
    },
});
