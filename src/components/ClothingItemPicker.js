import React, { useState, useEffect, useRef } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    Image,
    ScrollView,
    StyleSheet,
    ActivityIndicator,
    SafeAreaView,
    TextInput,
    Alert,
    Linking,
    Platform,
    FlatList,
    TouchableWithoutFeedback,
    Keyboard
} from 'react-native';
import axios from 'axios';
import { fetchArticleTypes, fetchItems, searchShop, addExternalClosetItem, getUserCloset, uploadUserItem, deleteUserItem } from '../services/api';
// ... imports

import { CONFIG } from '../constants/config';
import { NEO_COLORS, NEO_STYLE } from '../constants/theme';
import { NeoLoader } from './NeoLoader';
import { ShoeSizeFinder } from './ShoeSizeFinder';

export const ClothingItemPicker = ({ visible, onClose, onItemSelected, category }) => {
    const [articleTypes, setArticleTypes] = useState([]);
    const [selectedType, setSelectedType] = useState('');
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('database'); // 'database' | 'closet' | 'search'
    const [userItems, setUserItems] = useState([]);

    // Search State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searchError, setSearchError] = useState(null);
    const [gender, setGender] = useState('all'); // 'all', 'men', 'women'
    const [clothingOnly, setClothingOnly] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [resultBuffer, setResultBuffer] = useState([]);
    const [serverHasMore, setServerHasMore] = useState(true);
    const abortController = useRef(null);
    const [showSizeFinder, setShowSizeFinder] = useState(false);

    // Cleanup on unmount or close
    useEffect(() => {
        return () => {
            if (abortController.current) {
                abortController.current.abort();
            }
        };
    }, []);

    useEffect(() => {
        if (visible && category) {
            // Reset search state when category changes or modal opens
            setSearchQuery('');
            setSearchResults([]);
            setSearchError(null);
            setPage(1);
            setHasMore(true);
            setResultBuffer([]);
            setServerHasMore(true);
            setGender('all');

            if (activeTab === 'database') {
                loadArticleTypes();
            } else if (activeTab === 'closet') {
                loadUserCloset();
            }
        } else if (!visible) {
            // Modal closed: abort any ongoing requests
            if (abortController.current) {
                console.log('Modal closed, aborting requests...');
                abortController.current.abort();
            }
        }
    }, [visible, category, activeTab]);

    const loadArticleTypes = async () => {
        const types = await fetchArticleTypes(category);
        setArticleTypes(types);
        setSelectedType('');
        setItems([]);
    };

    const loadItems = async (type) => {
        setSelectedType(type);
        setLoading(true);
        const fetchedItems = await fetchItems(type);
        setItems(fetchedItems);
        setLoading(false);
    };

    const loadUserCloset = async () => {
        console.log('loadUserCloset called for category:', category);
        setLoading(true);
        try {
            const fetchedItems = await getUserCloset(category);
            console.log('Fetched items:', fetchedItems.length);
            setUserItems(fetchedItems);
        } catch (err) {
            console.error('Error loading user closet:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleGenderSelect = async (selectedGender) => {
        setGender(selectedGender);
    };

    const handleClothingOnlyToggle = () => {
        const newValue = !clothingOnly;
        setClothingOnly(newValue);
    };

    const performSearch = async (query, pageNum, genderVal, clothingOnlyVal) => {
        // Cancel previous request
        if (abortController.current) {
            abortController.current.abort();
        }
        abortController.current = new AbortController();
        const signal = abortController.current.signal;

        setLoading(true);
        setSearchError(null);
        setPage(pageNum);
        setHasMore(true);
        setResultBuffer([]);
        setServerHasMore(true);
        setSearchResults([]);

        try {
            const data = await searchShop(query, pageNum, genderVal, clothingOnlyVal, signal);
            let fetchedItems = data.results || [];
            let nextStart = data.nextPageStart;
            let hasNext = data.hasNextPage;

            // Initial buffer fill: try to get at least 8 items
            if (fetchedItems.length < 8 && hasNext && nextStart) {
                try {
                    const data2 = await searchShop(query, nextStart, genderVal, clothingOnlyVal, signal);
                    fetchedItems = [...fetchedItems, ...(data2.results || [])];
                    nextStart = data2.nextPageStart;
                    hasNext = data2.hasNextPage;
                } catch (e) {
                    if (e.name !== 'CanceledError' && !axios.isCancel(e)) {
                        console.warn('Failed to fetch second batch for initial load', e);
                    }
                }
            }

            const toDisplay = fetchedItems.slice(0, 8);
            const remaining = fetchedItems.slice(8);

            setSearchResults(toDisplay);
            setResultBuffer(remaining);

            setPage(nextStart || (pageNum + 10));
            setServerHasMore(hasNext);
            setHasMore(hasNext || remaining.length > 0);

        } catch (err) {
            if (axios.isCancel(err)) {
                console.log('Search cancelled');
            } else {
                setSearchError('Search failed. Check API keys.');
            }
        } finally {
            if (!signal.aborted) {
                setLoading(false);
            }
        }
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        performSearch(searchQuery, 1, gender, clothingOnly);
    };

    const loadMoreResults = async () => {
        if (!hasMore || isLoadingMore) return;
        setIsLoadingMore(true);
        try {
            let currentBuffer = [...resultBuffer];
            let currentPage = page;
            let currentServerHasMore = serverHasMore;
            const signal = abortController.current ? abortController.current.signal : null;

            // Fill buffer to at least 8
            while (currentBuffer.length < 8 && currentServerHasMore) {
                if (signal && signal.aborted) break;

                const data = await searchShop(searchQuery, currentPage, gender, clothingOnly, signal);
                const newItems = data.results || [];
                currentBuffer = [...currentBuffer, ...newItems];

                currentServerHasMore = data.hasNextPage;
                currentPage = data.nextPageStart || (currentPage + 10);

                // Safety break
                if (!currentServerHasMore && newItems.length === 0) break;
            }

            if (signal && signal.aborted) return;

            const toAdd = currentBuffer.slice(0, 8);
            const remaining = currentBuffer.slice(8);

            setSearchResults(prev => [...prev, ...toAdd]);
            setResultBuffer(remaining);
            setPage(currentPage);
            setServerHasMore(currentServerHasMore);
            setHasMore(currentServerHasMore || remaining.length > 0);

        } catch (err) {
            if (axios.isCancel(err)) {
                console.log('Load more cancelled');
            } else {
                console.error('Error loading more results:', err);
            }
        } finally {
            if (abortController.current && !abortController.current.signal.aborted) {
                setIsLoadingMore(false);
            } else if (!abortController.current) {
                setIsLoadingMore(false);
            }
        }
    };

    const handleAddToCloset = async (item) => {
        await performAddToCloset(item);
    };

    const performAddToCloset = async (item) => {
        try {
            console.log('Adding item to closet:', item.image);
            setLoading(true);
            const newItem = await addExternalClosetItem(item.image, category, item.link, item.name || item.title);
            console.log('Item added, new item:', newItem);

            // Switch to closet tab. This will trigger the useEffect to call loadUserCloset.
            setActiveTab('closet');

        } catch (err) {
            console.error('Error in performAddToCloset:', err);
            if (Platform.OS === 'web') {
                alert("Error: Failed to add item to closet.");
            } else {
                Alert.alert("Error", "Failed to add item to closet.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleUpload = async () => {
        if (Platform.OS === 'web') {
            // On web, we can just launch the library which typically offers camera option on mobile browsers
            pickImage();
            return;
        }

        Alert.alert(
            "Upload New Item",
            "Choose a source",
            [
                {
                    text: "Camera",
                    onPress: takePhoto
                },
                {
                    text: "Gallery",
                    onPress: pickImage
                },
                {
                    text: "Cancel",
                    style: "cancel"
                }
            ]
        );
    };

    const pickImage = async () => {
        try {
            const { status } = await import('expo-image-picker').then(module => module.requestMediaLibraryPermissionsAsync());
            if (status !== 'granted') {
                alert('Permission needed to access camera roll');
                return;
            }

            const result = await import('expo-image-picker').then(module => module.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            }));

            if (!result.canceled) {
                processUpload(result.assets[0].uri);
            }
        } catch (error) {
            console.error('Pick image failed:', error);
            alert('Failed to pick image');
        }
    };

    const takePhoto = async () => {
        try {
            const { status } = await import('expo-image-picker').then(module => module.requestCameraPermissionsAsync());
            if (status !== 'granted') {
                alert('Permission needed to access camera');
                return;
            }

            const result = await import('expo-image-picker').then(module => module.launchCameraAsync({
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            }));

            if (!result.canceled) {
                processUpload(result.assets[0].uri);
            }
        } catch (error) {
            console.error('Take photo failed:', error);
            alert('Failed to take photo');
        }
    };

    const processUpload = async (uri) => {
        setLoading(true);
        try {
            await uploadUserItem(uri, category);
            await loadUserCloset(); // Refresh list
        } catch (error) {
            console.error('Upload failed:', error);
            alert('Failed to upload item');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteItem = async (item) => {
        // Optimistically remove from UI immediately
        setUserItems(prevItems => prevItems.filter(i => i.id !== item.id));

        try {
            // Extract numeric ID if it has 'user_' prefix
            const dbId = item.id.toString().startsWith('user_')
                ? item.id.toString().replace('user_', '')
                : item.id;

            await deleteUserItem(dbId);
        } catch (err) {
            console.error('Error deleting item:', err);
            // Revert on failure (optional, but good UX)
            loadUserCloset();
            if (Platform.OS === 'web') {
                alert("Error: Failed to delete item.");
            } else {
                Alert.alert("Error", "Failed to delete item.");
            }
        }
    };

    const getTitle = () => {
        if (activeTab === 'closet') return `YOUR ${category}`;
        if (activeTab === 'search') return `SEARCH ${category}`;
        return `SELECT ${category}`;
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaView style={styles.container}>
                {showSizeFinder ? (
                    <ShoeSizeFinder
                        onClose={() => setShowSizeFinder(false)}
                        category={category}
                    />
                ) : (
                <>
                <View style={styles.header}>
                    <Text style={styles.title}>{getTitle()}</Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Text style={styles.closeText}>Close</Text>
                    </TouchableOpacity>
                </View>

                {/* Tabs */}
                <View style={styles.tabContainer}>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'database' && styles.activeTab]}
                        onPress={() => setActiveTab('database')}
                    >
                        <Text style={[styles.tabText, activeTab === 'database' && styles.activeTabText]}>DATABASE</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'closet' && styles.activeTab]}
                        onPress={() => setActiveTab('closet')}
                    >
                        <Text style={[styles.tabText, activeTab === 'closet' && styles.activeTabText]}>MY CLOSET</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'search' && styles.activeTab]}
                        onPress={() => setActiveTab('search')}
                    >
                        <Text style={[styles.tabText, activeTab === 'search' && styles.activeTabText]}>WEB SEARCH</Text>
                    </TouchableOpacity>
                </View>

                {category === 'Footwear' && (
                    <TouchableOpacity
                        style={styles.findSizeButton}
                        onPress={() => setShowSizeFinder(true)}
                    >
                        <Text style={styles.findSizeText}>FIND MY SIZE</Text>
                    </TouchableOpacity>
                )}

                <View style={styles.content}>
                    {activeTab === 'database' && (
                        <>
                            <View style={styles.sidebar}>
                                <ScrollView>
                                    {articleTypes.map((type) => (
                                        <TouchableOpacity
                                            key={type}
                                            style={[styles.typeItem, selectedType === type && styles.selectedType]}
                                            onPress={() => loadItems(type)}
                                        >
                                            <Text style={[styles.typeText, selectedType === type && styles.selectedTypeText]}>
                                                {type}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>

                            <View style={styles.main}>
                                {loading ? (
                                    <NeoLoader />
                                ) : (
                                    <ScrollView
                                        keyboardDismissMode="on-drag"
                                        keyboardShouldPersistTaps="handled"
                                    >
                                        <View style={styles.grid}>
                                            {items.map((item) => (
                                                <View
                                                    key={item.id}
                                                    style={styles.gridItem}
                                                >
                                                    <Image
                                                        source={{ uri: item.thumb.startsWith('http') ? item.thumb : `${CONFIG.API_URL}${item.thumb}` }}
                                                        style={styles.itemImage}
                                                    />
                                                    <Text numberOfLines={1} style={styles.itemName}>{item.name}</Text>

                                                    <TouchableOpacity
                                                        style={styles.addButton}
                                                        onPress={() => {
                                                            const fullImageUrl = item.thumb.startsWith('http') ? item.thumb : `${CONFIG.API_URL}${item.thumb}`;
                                                            handleAddToCloset({ ...item, image: fullImageUrl, name: item.name });
                                                        }}
                                                    >
                                                        <Text style={styles.addButtonText}>ADD TO CLOSET</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            ))}
                                        </View>
                                    </ScrollView>
                                )}
                            </View>
                        </>
                    )}

                    {activeTab === 'closet' && (
                        <View style={styles.closetContainer}>
                            <TouchableOpacity style={styles.uploadButton} onPress={handleUpload}>
                                <Text style={styles.uploadButtonText}>+ UPLOAD NEW ITEM</Text>
                            </TouchableOpacity>

                            {loading ? (
                                <NeoLoader style={{ marginTop: 20 }} />
                            ) : (
                                <ScrollView
                                    contentContainerStyle={styles.closetGrid}
                                    keyboardDismissMode="on-drag"
                                    keyboardShouldPersistTaps="handled"
                                >
                                    {userItems.length === 0 ? (
                                        <Text style={styles.emptyText}>No items uploaded yet.</Text>
                                    ) : (
                                        userItems.map((item) => (
                                            <View key={item.id} style={styles.gridItem}>
                                                <TouchableOpacity
                                                    onPress={() => {
                                                        onItemSelected(item);
                                                        onClose();
                                                    }}
                                                >
                                                    <Image
                                                        source={{ uri: item.thumb }}
                                                        style={styles.itemImage}
                                                    />
                                                    <Text numberOfLines={1} style={styles.itemName}>{item.name}</Text>
                                                </TouchableOpacity>

                                                {item.link && (
                                                    <TouchableOpacity
                                                        style={styles.buyButton}
                                                        onPress={() => Linking.openURL(item.link)}
                                                    >
                                                        <Text style={styles.buyButtonText}>BUY</Text>
                                                    </TouchableOpacity>
                                                )}

                                                <TouchableOpacity
                                                    style={styles.deleteButton}
                                                    onPress={() => handleDeleteItem(item)}
                                                >
                                                    <Text style={styles.deleteButtonText}>✕</Text>
                                                </TouchableOpacity>
                                            </View>
                                        ))
                                    )}
                                </ScrollView>
                            )}
                        </View>
                    )}

                    {activeTab === 'search' && (
                        <View style={styles.closetContainer}>
                            <View style={styles.searchRow}>
                                <TextInput
                                    style={styles.searchInput}
                                    placeholder={`Search for ${category}...`}
                                    value={searchQuery}
                                    onChangeText={setSearchQuery}
                                    onSubmitEditing={handleSearch}
                                    returnKeyType="done"
                                />
                                <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
                                    <Text style={styles.searchButtonText}>GO</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.genderContainer}>
                                {['all', 'men', 'women'].map((g) => (
                                    <TouchableOpacity
                                        key={g}
                                        style={[styles.genderButton, gender === g && styles.activeGenderButton]}
                                        onPress={() => handleGenderSelect(g)}
                                    >
                                        <Text style={[styles.genderText, gender === g && styles.activeGenderText]}>
                                            {g.toUpperCase()}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {/* Clothing Only Filter */}
                            <View style={styles.filterContainer}>
                                <TouchableOpacity
                                    style={styles.checkboxContainer}
                                    onPress={handleClothingOnlyToggle}
                                >
                                    <View style={[styles.checkbox, clothingOnly && styles.checkboxChecked]}>
                                        {clothingOnly && <Text style={styles.checkmark}>✓</Text>}
                                    </View>
                                    <Text style={styles.checkboxLabel}>Clothing Only (No Models)</Text>
                                </TouchableOpacity>
                            </View>

                            {searchError && <Text style={{ color: 'red', textAlign: 'center' }}>{searchError}</Text>}

                            {loading ? (
                                <NeoLoader style={{ marginTop: 20 }} />
                            ) : (
                                <FlatList
                                    keyboardDismissMode="on-drag"
                                    keyboardShouldPersistTaps="handled"
                                    data={searchResults}
                                    keyExtractor={(item, index) => index.toString()}
                                    numColumns={2}
                                    columnWrapperStyle={{ justifyContent: 'space-between' }}
                                    renderItem={({ item }) => (
                                        <SearchResultItem
                                            item={item}
                                            onAddToCloset={(item) => handleAddToCloset({ ...item, name: item.title || item.name })}
                                        />
                                    )}
                                    ListFooterComponent={
                                        isLoadingMore ? (
                                            <NeoLoader size="small" style={{ marginVertical: 20 }} />
                                        ) : (hasMore && searchResults.length > 0) ? (
                                            <TouchableOpacity style={styles.loadMoreButton} onPress={loadMoreResults}>
                                                <Text style={styles.loadMoreText}>LOAD MORE</Text>
                                            </TouchableOpacity>
                                        ) : null
                                    }
                                    contentContainerStyle={{ paddingBottom: 20 }}
                                />
                            )}
                        </View>
                    )}
                </View>
                </>
                )}
            </SafeAreaView>
        </Modal>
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
    closeText: {
        color: NEO_COLORS.primary,
        fontSize: 16,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    content: {
        flex: 1,
        flexDirection: 'row',
    },
    sidebar: {
        width: '35%',
        backgroundColor: NEO_COLORS.white,
        borderRightWidth: 3,
        borderRightColor: '#000',
    },
    main: {
        flex: 1,
        padding: 10,
    },
    typeItem: {
        padding: 12,
        borderBottomWidth: 2,
        borderBottomColor: '#000',
    },
    selectedType: {
        backgroundColor: NEO_COLORS.accent,
        borderLeftWidth: 5,
        borderLeftColor: NEO_COLORS.primary,
    },
    typeText: {
        fontSize: 14,
        color: NEO_COLORS.text,
        fontWeight: 'bold',
    },
    selectedTypeText: {
        color: NEO_COLORS.text,
        fontWeight: '900',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    gridItem: {
        width: '48%',
        marginBottom: 16,
        backgroundColor: NEO_COLORS.white,
        padding: 8,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    itemImage: {
        width: '100%',
        height: 120,
        resizeMode: 'contain',
        marginBottom: 8,
    },
    itemName: {
        fontSize: 12,
        textAlign: 'center',
        color: NEO_COLORS.text,
        fontWeight: 'bold',
    },
    priceText: {
        fontSize: 10,
        textAlign: 'center',
        color: 'green',
        fontWeight: 'bold',
    },
    tabContainer: {
        flexDirection: 'row',
        borderBottomWidth: 3,
        borderBottomColor: '#000',
    },
    tab: {
        flex: 1,
        paddingVertical: 15,
        alignItems: 'center',
        backgroundColor: '#E5E7EB',
    },
    activeTab: {
        backgroundColor: NEO_COLORS.white,
    },
    tabText: {
        fontWeight: 'bold',
        color: '#6B7280',
        fontSize: 12,
    },
    activeTabText: {
        color: NEO_COLORS.text,
        fontWeight: '900',
    },
    closetContainer: {
        flex: 1,
        padding: 10,
    },
    closetGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    uploadButton: {
        backgroundColor: NEO_COLORS.primary,
        padding: 15,
        alignItems: 'center',
        marginBottom: 20,
        ...NEO_STYLE,
        borderRadius: 0,
    },
    uploadButtonText: {
        color: NEO_COLORS.text,
        fontWeight: '900',
        textTransform: 'uppercase',
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        color: '#6B7280',
        fontWeight: 'bold',
    },
    searchRow: {
        flexDirection: 'row',
        marginBottom: 15,
    },
    searchInput: {
        flex: 1,
        backgroundColor: '#fff',
        borderWidth: 2,
        borderColor: '#000',
        padding: 10,
        marginRight: 10,
        ...NEO_STYLE,
    },
    searchButton: {
        backgroundColor: 'black',
        padding: 10,
        justifyContent: 'center',
        ...NEO_STYLE,
    },
    searchButtonText: {
        color: 'white',
        fontWeight: 'bold',
    },
    imageContainer: {
        width: '100%',
        height: 200, // Increased height for better visibility
        backgroundColor: 'transparent',
        marginBottom: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    searchItemImage: {
        width: '100%',
        height: '100%',
    },
    loadMoreButton: {
        backgroundColor: 'black',
        padding: 15,
        marginVertical: 20,
        alignItems: 'center',
        ...NEO_STYLE,
    },
    loadMoreText: {
        color: 'white',
        fontWeight: '900',
        textTransform: 'uppercase',
    },
    deleteButton: {
        position: 'absolute',
        top: 5,
        right: 5,
        backgroundColor: NEO_COLORS.error,
        width: 30,
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
        ...NEO_STYLE,
        borderRadius: 0,
        padding: 0,
    },
    deleteButtonText: {
        color: 'black',
        fontWeight: '900',
        fontSize: 16,
    },
    genderContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 10,
    },
    genderButton: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        marginHorizontal: 5,
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 20,
    },
    activeGenderButton: {
        backgroundColor: 'black',
        borderColor: 'black',
    },
    genderText: {
        fontSize: 12,
        color: '#666',
        fontWeight: 'bold',
    },
    activeGenderText: {
        color: 'white',
    },
    filterContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 10,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    checkbox: {
        width: 20,
        height: 20,
        borderWidth: 2,
        borderColor: '#000',
        marginRight: 8,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    checkboxChecked: {
        backgroundColor: '#000',
    },
    checkmark: {
        color: '#fff',
        fontSize: 14,
        fontWeight: 'bold',
    },
    checkboxLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: NEO_COLORS.text,
    },
    addButton: {
        backgroundColor: NEO_COLORS.secondary,
        padding: 8,
        marginTop: 8,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#000',
    },
    addButtonText: {
        fontWeight: 'bold',
        fontSize: 10,
        color: NEO_COLORS.text,
    },
    navButton: {
        position: 'absolute',
        top: '50%',
        marginTop: -15,
        backgroundColor: 'rgba(0,0,0,0.5)',
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    navText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 18,
    },
    buyButton: {
        backgroundColor: NEO_COLORS.primary,
        padding: 5,
        marginTop: 5,
        alignItems: 'center',
        ...NEO_STYLE,
    },
    buyButtonText: {
        color: NEO_COLORS.text,
        fontWeight: '900',
        fontSize: 10,
    },
    findSizeButton: {
        backgroundColor: NEO_COLORS.accent,
        padding: 12,
        alignItems: 'center',
        borderBottomWidth: 3,
        borderBottomColor: '#000',
    },
    findSizeText: {
        color: NEO_COLORS.text,
        fontWeight: '900',
        fontSize: 14,
        textTransform: 'uppercase',
    },
});

const SearchResultItem = ({ item, onAddToCloset }) => {
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const images = item.images && item.images.length > 0 ? item.images : [item.image];

    const nextImage = () => {
        setCurrentImageIndex((prev) => (prev + 1) % images.length);
    };

    const prevImage = () => {
        setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    const currentImage = images[currentImageIndex];

    return (
        <View style={[styles.gridItem, { width: '48%', alignSelf: 'flex-start' }]}>
            <View style={styles.imageContainer}>
                <Image
                    source={{ uri: currentImage }}
                    style={styles.searchItemImage}
                    resizeMode="contain"
                />

                {images.length > 1 && (
                    <>
                        <TouchableOpacity
                            style={[styles.navButton, { left: 5 }]}
                            onPress={prevImage}
                        >
                            <Text style={styles.navText}>‹</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.navButton, { right: 5 }]}
                            onPress={nextImage}
                        >
                            <Text style={styles.navText}>›</Text>
                        </TouchableOpacity>
                        <View style={{
                            position: 'absolute',
                            bottom: 5,
                            backgroundColor: 'rgba(0,0,0,0.3)',
                            paddingHorizontal: 6,
                            borderRadius: 10,
                        }}>
                            <Text style={{ color: 'white', fontSize: 10 }}>
                                {currentImageIndex + 1}/{images.length}
                            </Text>
                        </View>
                    </>
                )}
            </View>
            <Text numberOfLines={2} style={styles.itemName}>{item.title}</Text>
            <Text style={styles.priceText}>{item.price}</Text>

            <TouchableOpacity
                style={styles.addButton}
                onPress={() => onAddToCloset({ ...item, image: currentImage })}
            >
                <Text style={styles.addButtonText}>ADD TO CLOSET</Text>
            </TouchableOpacity>
        </View>
    );
};
