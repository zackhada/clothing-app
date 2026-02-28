// Shoe size conversion data
// Foot length in cm mapped to standard sizes and brand-specific sizes

export const BRANDS = ['Nike', 'Adidas', 'New Balance', 'Converse', 'Vans', 'Dr. Martens'];

// Men's size table: foot length (cm) → sizes
export const SHOE_SIZE_DATA = {
    men: [
        { cm: 22.5, us: 4,    uk: 3.5,  eu: 36,   nike: 4,    adidas: 4,    newBalance: 4,    converse: 3,    vans: 4,    docMartens: 3 },
        { cm: 23,   us: 4.5,  uk: 4,    eu: 36.5, nike: 4.5,  adidas: 4.5,  newBalance: 4.5,  converse: 3.5,  vans: 4.5,  docMartens: 3 },
        { cm: 23.5, us: 5,    uk: 4.5,  eu: 37.5, nike: 5,    adidas: 5,    newBalance: 5,    converse: 4,    vans: 5,    docMartens: 4 },
        { cm: 24,   us: 5.5,  uk: 5,    eu: 38,   nike: 5.5,  adidas: 5.5,  newBalance: 5.5,  converse: 4.5,  vans: 5.5,  docMartens: 4 },
        { cm: 24.5, us: 6,    uk: 5.5,  eu: 38.5, nike: 6,    adidas: 6,    newBalance: 6,    converse: 5,    vans: 6,    docMartens: 5 },
        { cm: 25,   us: 6.5,  uk: 6,    eu: 39,   nike: 6.5,  adidas: 6.5,  newBalance: 6.5,  converse: 5.5,  vans: 6.5,  docMartens: 5 },
        { cm: 25.5, us: 7,    uk: 6,    eu: 40,   nike: 7,    adidas: 7,    newBalance: 7,    converse: 6,    vans: 7,    docMartens: 6 },
        { cm: 26,   us: 7.5,  uk: 6.5,  eu: 40.5, nike: 7.5,  adidas: 7.5,  newBalance: 7.5,  converse: 6.5,  vans: 7.5,  docMartens: 6 },
        { cm: 26.5, us: 8,    uk: 7,    eu: 41,   nike: 8,    adidas: 8,    newBalance: 8,    converse: 7,    vans: 8,    docMartens: 7 },
        { cm: 27,   us: 8.5,  uk: 7.5,  eu: 42,   nike: 8.5,  adidas: 8.5,  newBalance: 8.5,  converse: 7.5,  vans: 8.5,  docMartens: 7 },
        { cm: 27.5, us: 9,    uk: 8,    eu: 42.5, nike: 9,    adidas: 9,    newBalance: 9,    converse: 8,    vans: 9,    docMartens: 8 },
        { cm: 28,   us: 9.5,  uk: 8.5,  eu: 43,   nike: 9.5,  adidas: 9.5,  newBalance: 9.5,  converse: 8.5,  vans: 9.5,  docMartens: 8 },
        { cm: 28.5, us: 10,   uk: 9,    eu: 44,   nike: 10,   adidas: 10,   newBalance: 10,   converse: 9,    vans: 10,   docMartens: 9 },
        { cm: 29,   us: 10.5, uk: 9.5,  eu: 44.5, nike: 10.5, adidas: 10.5, newBalance: 10.5, converse: 9.5,  vans: 10.5, docMartens: 9 },
        { cm: 29.5, us: 11,   uk: 10,   eu: 45,   nike: 11,   adidas: 11,   newBalance: 11,   converse: 10,   vans: 11,   docMartens: 10 },
        { cm: 30,   us: 11.5, uk: 10.5, eu: 45.5, nike: 11.5, adidas: 11.5, newBalance: 11.5, converse: 10.5, vans: 11.5, docMartens: 10 },
        { cm: 30.5, us: 12,   uk: 11,   eu: 46,   nike: 12,   adidas: 12,   newBalance: 12,   converse: 11,   vans: 12,   docMartens: 11 },
        { cm: 31,   us: 12.5, uk: 11.5, eu: 47,   nike: 12.5, adidas: 12.5, newBalance: 12.5, converse: 11.5, vans: 12.5, docMartens: 11 },
        { cm: 31.5, us: 13,   uk: 12,   eu: 47.5, nike: 13,   adidas: 13,   newBalance: 13,   converse: 12,   vans: 13,   docMartens: 12 },
        { cm: 32,   us: 14,   uk: 13,   eu: 48.5, nike: 14,   adidas: 14,   newBalance: 14,   converse: 13,   vans: 14,   docMartens: 13 },
    ],
    women: [
        { cm: 21.5, us: 4,    uk: 2,    eu: 34.5, nike: 4,    adidas: 4,    newBalance: 4,    converse: 3,    vans: 4,    docMartens: 3 },
        { cm: 22,   us: 4.5,  uk: 2.5,  eu: 35,   nike: 4.5,  adidas: 4.5,  newBalance: 4.5,  converse: 3.5,  vans: 4.5,  docMartens: 3 },
        { cm: 22.5, us: 5,    uk: 3,    eu: 35.5, nike: 5,    adidas: 5,    newBalance: 5,    converse: 4,    vans: 5,    docMartens: 3 },
        { cm: 23,   us: 5.5,  uk: 3.5,  eu: 36,   nike: 5.5,  adidas: 5.5,  newBalance: 5.5,  converse: 4.5,  vans: 5.5,  docMartens: 4 },
        { cm: 23.5, us: 6,    uk: 4,    eu: 36.5, nike: 6,    adidas: 6,    newBalance: 6,    converse: 5,    vans: 6,    docMartens: 4 },
        { cm: 24,   us: 6.5,  uk: 4.5,  eu: 37.5, nike: 6.5,  adidas: 6.5,  newBalance: 6.5,  converse: 5.5,  vans: 6.5,  docMartens: 5 },
        { cm: 24.5, us: 7,    uk: 5,    eu: 38,   nike: 7,    adidas: 7,    newBalance: 7,    converse: 6,    vans: 7,    docMartens: 5 },
        { cm: 25,   us: 7.5,  uk: 5.5,  eu: 38.5, nike: 7.5,  adidas: 7.5,  newBalance: 7.5,  converse: 6.5,  vans: 7.5,  docMartens: 6 },
        { cm: 25.5, us: 8,    uk: 6,    eu: 39,   nike: 8,    adidas: 8,    newBalance: 8,    converse: 7,    vans: 8,    docMartens: 6 },
        { cm: 26,   us: 8.5,  uk: 6.5,  eu: 40,   nike: 8.5,  adidas: 8.5,  newBalance: 8.5,  converse: 7.5,  vans: 8.5,  docMartens: 7 },
        { cm: 26.5, us: 9,    uk: 7,    eu: 40.5, nike: 9,    adidas: 9,    newBalance: 9,    converse: 8,    vans: 9,    docMartens: 7 },
        { cm: 27,   us: 9.5,  uk: 7.5,  eu: 41,   nike: 9.5,  adidas: 9.5,  newBalance: 9.5,  converse: 8.5,  vans: 9.5,  docMartens: 8 },
        { cm: 27.5, us: 10,   uk: 8,    eu: 42,   nike: 10,   adidas: 10,   newBalance: 10,   converse: 9,    vans: 10,   docMartens: 8 },
        { cm: 28,   us: 10.5, uk: 8.5,  eu: 42.5, nike: 10.5, adidas: 10.5, newBalance: 10.5, converse: 9.5,  vans: 10.5, docMartens: 9 },
        { cm: 28.5, us: 11,   uk: 9,    eu: 43,   nike: 11,   adidas: 11,   newBalance: 11,   converse: 10,   vans: 11,   docMartens: 9 },
        { cm: 29,   us: 11.5, uk: 9.5,  eu: 44,   nike: 11.5, adidas: 11.5, newBalance: 11.5, converse: 10.5, vans: 11.5, docMartens: 10 },
        { cm: 29.5, us: 12,   uk: 10,   eu: 44.5, nike: 12,   adidas: 12,   newBalance: 12,   converse: 11,   vans: 12,   docMartens: 10 },
    ],
};

// Brand key mapping for data lookup
export const BRAND_KEYS = {
    'Nike': 'nike',
    'Adidas': 'adidas',
    'New Balance': 'newBalance',
    'Converse': 'converse',
    'Vans': 'vans',
    'Dr. Martens': 'docMartens',
};

export const WIDTH_DATA = {
    narrow: { code: 'B (Men) / AA (Women)', advice: 'Consider going down half a size in wider-fitting brands like New Balance.' },
    regular: { code: 'D (Men) / B (Women)', advice: 'Standard width. Most brands will fit true to size.' },
    wide: { code: '2E (Men) / D (Women)', advice: 'Look for "Wide" options. New Balance and Nike offer wide models.' },
};

export const BRAND_NOTES = {
    'Nike': 'Runs slightly narrow. If between sizes, go half size up.',
    'Adidas': 'Generally true to size. Boost models may feel snug at first.',
    'New Balance': 'Generous fit, especially in width. Great for wide feet.',
    'Converse': 'Runs a full size large. Most people size down by 1.',
    'Vans': 'Runs true to size. Slip-ons may feel tighter initially.',
    'Dr. Martens': 'Runs large. Size down by 1. Break-in period required.',
};

// Helper: find the closest row by foot length in cm
export function findSizeByFootLength(cm, gender) {
    const table = SHOE_SIZE_DATA[gender] || SHOE_SIZE_DATA.men;
    let closest = table[0];
    let minDiff = Math.abs(cm - closest.cm);
    for (const row of table) {
        const diff = Math.abs(cm - row.cm);
        if (diff < minDiff) {
            minDiff = diff;
            closest = row;
        }
    }
    return closest;
}

// Helper: find row by brand + size
export function findSizeByBrand(brand, size, gender) {
    const table = SHOE_SIZE_DATA[gender] || SHOE_SIZE_DATA.men;
    const key = BRAND_KEYS[brand];
    if (!key) return null;
    let closest = null;
    let minDiff = Infinity;
    for (const row of table) {
        const diff = Math.abs(row[key] - size);
        if (diff < minDiff) {
            minDiff = diff;
            closest = row;
        }
    }
    return closest;
}

// Get available sizes for a brand+gender (for the picker)
export function getBrandSizes(brand, gender) {
    const table = SHOE_SIZE_DATA[gender] || SHOE_SIZE_DATA.men;
    const key = BRAND_KEYS[brand];
    if (!key) return [];
    return [...new Set(table.map(row => row[key]))];
}
