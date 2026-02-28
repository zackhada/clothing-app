require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { GoogleAuth } = require('google-auth-library');
const auth = new GoogleAuth({
  scopes: 'https://www.googleapis.com/auth/cloud-platform'
});

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increase limit for base64 images

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

const GOOGLE_CLOUD_PROJECT_ID = 'appraisal-document-ocr';
const GOOGLE_CLOUD_REGION = 'us-central1';
const BUCKET_NAME = 'clothing_database'; // Replace with your actual bucket name if different

const { Storage } = require('@google-cloud/storage');
const storage = new Storage({ projectId: GOOGLE_CLOUD_PROJECT_ID });
const bucket = storage.bucket(BUCKET_NAME);



const DATASET_PATH = path.join(__dirname, 'fashion_dataset');
const DB_PATH = path.join(__dirname, 'database.sqlite');

// Database connection
const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE, (err) => {
  if (err) {
    console.error('❌ Error opening database:', err.message);
  } else {
    console.log('✅ Connected to SQLite database.');
  }
});

// Helper to run queries
const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// Get article types (sub-categories) for a specific category (Topwear/Bottomwear)
app.get('/api/article-types', (req, res) => {
  const { category } = req.query;
  // Map frontend category names to DB masterCategory
  let dbCategory = category;
  if (category === 'Top') dbCategory = 'Topwear';
  if (category === 'Bottom') dbCategory = 'Bottomwear';
  if (category === 'Shoes') dbCategory = 'Footwear';

  const query = `SELECT DISTINCT subCategory as type FROM items WHERE masterCategory = ? ORDER BY subCategory`;

  db.all(query, [dbCategory], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows.map(row => row.type));
  });
});

// Get items by type (subCategory)
app.get('/api/items/:type', (req, res) => {
  const { type } = req.params;
  const query = `SELECT * FROM items WHERE subCategory = ? LIMIT 50`; // Limit to 50 for performance

  db.all(query, [type], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    const items = rows.map(item => {
      const paddedId = item.id.toString().padStart(10, '0');
      const subfolder = paddedId.substring(0, 3);
      const gcsUrl = `https://storage.googleapis.com/clothing_database/images/${subfolder}/${paddedId}.jpg`;

      return {
        id: item.id,
        name: item.productDisplayName,
        image: gcsUrl,
        thumb: gcsUrl, // Use same URL for thumb
        price: '$29.99' // Placeholder
      };
    });

    res.json(items);
  });
});

// Search endpoint
app.get('/api/search', async (req, res) => {
  const query = (req.query.q || '').toLowerCase().trim();
  if (!query) return res.json({ results: [] });

  // Simple SQL LIKE search for now (can be improved with FTS later)
  const sqlQuery = `
    SELECT * FROM items 
    WHERE lower(productDisplayName) LIKE ? 
       OR lower(articleType) LIKE ? 
       OR lower(baseColour) LIKE ?
    LIMIT 20
  `;
  const wildCard = `%${query}%`;

  try {
    const rows = await dbAll(sqlQuery, [wildCard, wildCard, wildCard]);

    const results = rows.map(item => {
      const paddedId = item.id.toString().padStart(10, '0');
      const subfolder = paddedId.substring(0, 3);
      const gcsUrl = `https://storage.googleapis.com/clothing_database/images/${subfolder}/${paddedId}.jpg`;

      return {
        id: item.id,
        name: item.productDisplayName,
        type: item.articleType,
        color: item.baseColour,
        category: item.masterCategory,
        url: gcsUrl,
        thumb: gcsUrl,
      };
    });

    console.log(`Search "${query}": ${results.length} results found`);
    res.json({ results });
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});


app.post('/api/virtual-try-on', async (req, res) => {
  try {
    const { personImage, garmentImage } = req.body;

    if (!personImage || !garmentImage) {
      return res.status(400).json({ error: 'Missing images' });
    }

    // Get auth token
    // Get auth token
    const client = await auth.getClient();
    const token = await client.getAccessToken();

    // Latest model endpoint
    const endpoint = `https://${GOOGLE_CLOUD_REGION}-aiplatform.googleapis.com/v1/projects/${GOOGLE_CLOUD_PROJECT_ID}/locations/${GOOGLE_CLOUD_REGION}/publishers/google/models/virtual-try-on-preview-08-04:predict`;

    const requestBody = {
      instances: [{
        personImage: { image: { bytesBase64Encoded: personImage } },
        productImages: [{ image: { bytesBase64Encoded: garmentImage } }]
      }],
      parameters: {
        sampleCount: 1,
        baseSteps: req.body.steps || 30,
        personGeneration: "allow_adult", // Ensure this parameter is correct for the new model
        addWatermark: false,
        safetySetting: "block_only_high"
      }
    };

    console.log('Sending request to Vertex AI...');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Vertex AI Error:', errorText);
      throw new Error(`Vertex AI Error: ${errorText}`);
    }

    const data = await response.json();
    console.log('Vertex AI response received');
    res.json(data);

  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/virtual-try-on-multi', async (req, res) => {
  try {
    const { personImage, topImage, bottomImage, footwearImage } = req.body;

    if (!personImage) {
      return res.status(400).json({ error: 'Missing person image' });
    }

    console.log('Received inputs:', {
      personImage: personImage ? 'present' : 'missing',
      topImage: topImage ? 'present' : 'missing',
      bottomImage: bottomImage ? 'present' : 'missing',
      footwearImage: footwearImage ? 'present' : 'missing'
    });

    const parts = [
      {
        text: "You are a professional virtual try-on assistant. Your task is to generate a photorealistic image of the person in the FIRST image wearing the clothing items shown in the subsequent images.\n\n" +
          "CRITICAL RULES:\n" +
          "1. PRESERVE THE FACE AND IDENTITY of the person in the FIRST image. This is the MOST IMPORTANT rule. Do NOT change their facial features, hair, or expression.\n" +
          "2. Ignore the faces and bodies of the models in the clothing images. Only use the CLOTHING items from those images.\n" +
          "3. If a clothing image (especially shoes) shows a full person, IGNORE that person entirely and only extract the clothing item.\n" +
          "4. Maintain the original pose and background of the first image as much as possible.\n\n" +
          "The person in the first image is wearing:"
      },
      { inline_data: { mime_type: "image/jpeg", data: personImage } }
    ];

    let promptText = "";

    if (topImage) {
      promptText += " the top shown in the next image,";
      parts.push({ inline_data: { mime_type: "image/jpeg", data: topImage } });
    }
    if (bottomImage) {
      promptText += " the bottom shown in the next image,";
      parts.push({ inline_data: { mime_type: "image/jpeg", data: bottomImage } });
    }
    if (footwearImage) {
      promptText += " the shoes shown in the next image.";
      parts.push({ inline_data: { mime_type: "image/jpeg", data: footwearImage } });
    }

    parts[0].text += promptText + "\n\nREMEMBER: Keep the face of the first person exactly as it is.";

    // --- COLLAGE MODE CHECK ---
    // If footwear is present, we switch to "Collage Mode" to avoid face distortion issues with the AI model.
    if (footwearImage) {
      console.log('Shoes detected. Switching to Collage Mode (Python Backend)...');
      try {
        const pythonResponse = await fetch(`http://localhost:${PYTHON_PORT}/collage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topImage, bottomImage, footwearImage })
        });

        if (!pythonResponse.ok) {
          throw new Error('Collage generation failed on Python server');
        }

        const collageData = await pythonResponse.json();
        const collageBase64 = collageData.image;

        // RE-BUILD the prompt and parts for Gemini
        // We discard the individual item parts added above and replace them with the collage.

        // Reset parts to just the system instruction + person image
        parts.length = 2;

        // Update prompt text
        parts[0].text = "You are a professional virtual try-on assistant. Your task is to generate a photorealistic image of the person in the FIRST image wearing the outfit shown in the collage image (SECOND image).\n\n" +
          "CRITICAL RULES:\n" +
          "1. PRESERVE THE FACE AND IDENTITY of the person in the FIRST image. This is the MOST IMPORTANT rule.\n" +
          "2. The second image shows the complete outfit (Top + Bottom + Shoes).\n" +
          "3. Apply this entire outfit to the person.\n" +
          "4. Maintain the original pose and background of the first image.\n\n" +
          "The person in the first image is wearing the outfit shown in the next image.";

        // Add the collage
        parts.push({ inline_data: { mime_type: "image/jpeg", data: collageBase64 } });

        console.log('DEBUG: Collage generated and added to parts. Parts length:', parts.length);
        console.log('DEBUG: Proceeding to Gemini API call...');

      } catch (err) {
        console.error('Collage mode failed:', err);
        throw new Error('Collage generation failed: ' + err.message);
      }
    }
    // --- END COLLAGE MODE ---

    const API_KEY = process.env.GEMINI_API_KEY;
    const MODEL = 'gemini-3-pro-image-preview';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

    const requestBody = {
      contents: [{ parts }],
      generationConfig: {
        responseModalities: ["IMAGE"], // Ensure we get an image
        imageConfig: {
          aspectRatio: "3:4"
        }
      }
    };

    console.log(`Sending multi-image request to ${MODEL}...`);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API Error:', data);
      throw new Error(data.error?.message || 'Gemini API failed');
    }

    // Extract image from response
    // Gemini returns: candidates[0].content.parts[].inline_data (or similar? No, usually text or blob?)
    // Wait, Gemini 2.5 Flash Image returns image?
    // My test script output showed: "candidates": [ { "content": { "parts": [ ..., { "inlineData": ... } ] } } ]

    const candidate = data.candidates?.[0];
    const imagePart = candidate?.content?.parts?.find(p => p.inlineData);

    if (!imagePart) {
      throw new Error('No image generated by Gemini');
    }

    // Return in the format the frontend expects (similar to Vertex AI predictions)
    // Vertex returns: { predictions: [ { bytesBase64Encoded: ... } ] }
    // I'll match that structure for consistency or just return the base64 directly
    // Let's match the structure to minimize frontend changes if possible, 
    // BUT the frontend service currently handles Vertex format.
    // I'll return a simplified structure and update the frontend service to handle it.

    res.json({
      image: imagePart.inlineData.data,
      mimeType: imagePart.inlineData.mimeType
    });

  } catch (error) {
    console.error('Multi-try-on error:', error);
    res.status(500).json({ error: error.message });
  }
});


const bucketName = 'clothing_database';

// ... (keep existing code)

app.get('/api/user/profile', (req, res) => {
  const query = `SELECT image_url FROM user_profile WHERE id = 1`;
  db.get(query, (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ image: row ? row.image_url : null });
  });
});

app.post('/api/user/generate-body', async (req, res) => {
  try {
    const { faceImage, mimeType = 'image/jpeg' } = req.body;
    if (!faceImage) {
      return res.status(400).json({ error: 'Missing face image' });
    }

    console.log('Generating body from face...');

    // 1. Call Gemini 2.5 Flash Image (Nano Banana) to generate body
    const API_KEY = process.env.GEMINI_API_KEY;
    const MODEL = 'gemini-3-pro-image-preview';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

    const prompt = "Generate a full-body photo of a person with this face. The person should be standing in a neutral pose, facing forward. They should be wearing a black t-shirt, black shorts, and black shoes. Simple white background.";

    const requestBody = {
      contents: [{
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mimeType, data: faceImage } }
        ]
      }],
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" }
      ],
      generationConfig: {
        responseModalities: ["IMAGE"],
        imageConfig: {
          aspectRatio: "3:4"
        }
      }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();
    console.log('Gemini response received');

    if (!response.ok) {
      console.error('Gemini API Error:', JSON.stringify(data));
      throw new Error(data.error?.message || 'Gemini API failed');
    }

    const candidate = data.candidates?.[0];
    const imagePart = candidate?.content?.parts?.find(p => p.inlineData);

    if (!imagePart) {
      throw new Error('No image generated by Gemini');
    }

    const generatedBodyBase64 = imagePart.inlineData.data;

    // 2. Upload to GCS
    const buffer = Buffer.from(generatedBodyBase64, 'base64');
    const filename = `users/body_1_${Date.now()}.jpg`; // Timestamp to avoid caching issues
    const file = storage.bucket(bucketName).file(filename);

    await file.save(buffer, {
      metadata: { contentType: 'image/jpeg' },
      // public: true, // Removed due to Uniform Bucket-Level Access
    });

    const publicUrl = `https://storage.googleapis.com/${bucketName}/${filename}`;
    console.log('Body generated and uploaded to:', publicUrl);

    // 3. Save to DB
    const updateSql = `INSERT OR REPLACE INTO user_profile (id, image_url) VALUES (1, ?)`;
    await new Promise((resolve, reject) => {
      db.run(updateSql, [publicUrl], (err) => {
        if (err) {
          console.error('Error saving to DB:', err);
          // We resolve anyway to not block the response, but ideally we should know.
          // Or reject if critical.
          resolve();
        } else {
          resolve();
        }
      });
    });

    res.json({ image: publicUrl });

  } catch (error) {
    console.error('Body generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// --- User Closet Feature ---

// Create user_closet table
db.run(`CREATE TABLE IF NOT EXISTS user_closet (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  category TEXT,
  image_url TEXT,
  link TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`, (err) => {
  if (!err) {
    // Attempt to add column if it doesn't exist (for existing DBs)
    db.run(`ALTER TABLE user_closet ADD COLUMN link TEXT`, (err) => {
      // Ignore error if column already exists
    });
    db.run(`ALTER TABLE user_closet ADD COLUMN name TEXT`, (err) => {
      // Ignore error if column already exists
    });
  }
});

// Upload item to closet
app.post('/api/user/closet/upload', async (req, res) => {
  try {
    const { image, category } = req.body;
    if (!image || !category) {
      return res.status(400).json({ error: 'Missing image or category' });
    }

    // Upload to GCS
    const buffer = Buffer.from(image, 'base64');
    const filename = `users/1/closet/${category}/${Date.now()}.jpg`; // Hardcoded user_id 1
    const file = storage.bucket(bucketName).file(filename);

    await file.save(buffer, {
      metadata: { contentType: 'image/jpeg' },
    });

    const publicUrl = `https://storage.googleapis.com/${bucketName}/${filename}`;
    const name = "Custom Item";

    // Save to DB
    const sql = `INSERT INTO user_closet (user_id, category, image_url, name) VALUES (1, ?, ?, ?)`;
    db.run(sql, [category, publicUrl, name], function (err) {
      if (err) {
        console.error('Error saving to user_closet:', err);
        return res.status(500).json({ error: err.message });
      }
      res.json({ id: this.lastID, image_url: publicUrl, name });
    });

  } catch (error) {
    console.error('Closet upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user closet items
app.get('/api/user/closet/:category', (req, res) => {
  const { category } = req.params;
  // Map frontend category to DB category if needed, but we'll try to keep them consistent
  // Frontend sends: 'Topwear', 'Bottomwear', 'Footwear'

  const sql = `SELECT * FROM user_closet WHERE user_id = 1 AND category = ? ORDER BY created_at DESC`;
  db.all(sql, [category], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    // Format to match item structure
    const items = rows.map(row => ({
      id: `user_${row.id}`, // Prefix to avoid collision with main DB ids
      name: row.name || 'My Uploaded Item',
      image: row.image_url,
      thumb: row.image_url,
      price: '',
      link: row.link,
      isUserItem: true
    }));

    res.json(items);
  });
});

// --- User Outfits Feature ---

// Create user_outfits table
db.run(`CREATE TABLE IF NOT EXISTS user_outfits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  image_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`, (err) => {
  if (err) {
    console.error('Error creating user_outfits table:', err);
  }
});

// Save generated outfit
app.post('/api/user/outfits', async (req, res) => {
  try {
    const { image } = req.body; // Expecting base64 or URL
    if (!image) {
      return res.status(400).json({ error: 'Missing image' });
    }

    let publicUrl = image;

    // If image is base64, upload to GCS
    if (!image.startsWith('http')) {
      // Strip the data:image/...;base64, prefix if present
      const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, 'base64');
      const filename = `users/1/outfits/${Date.now()}.jpg`; // Hardcoded user_id 1
      const file = storage.bucket(bucketName).file(filename);

      await file.save(buffer, {
        metadata: { contentType: 'image/jpeg' },
      });

      publicUrl = `https://storage.googleapis.com/${bucketName}/${filename}`;
    }

    // Save to DB
    const sql = `INSERT INTO user_outfits (user_id, image_url) VALUES (1, ?)`;
    db.run(sql, [publicUrl], function (err) {
      if (err) {
        console.error('Error saving to user_outfits:', err);
        return res.status(500).json({ error: err.message });
      }
      res.json({ id: this.lastID, image_url: publicUrl });
    });

  } catch (error) {
    console.error('Save outfit error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user outfits
app.get('/api/user/outfits', (req, res) => {
  const sql = `SELECT * FROM user_outfits WHERE user_id = 1 ORDER BY created_at DESC`;
  db.all(sql, [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Delete outfit
app.delete('/api/user/outfits/:id', (req, res) => {
  const { id } = req.params;
  console.log(`Attempting to delete outfit with ID: ${id}`);
  const sql = `DELETE FROM user_outfits WHERE id = ? AND user_id = 1`;
  db.run(sql, [id], function (err) {
    if (err) {
      console.error('Error deleting outfit:', err);
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Outfit not found' });
    }
    res.json({ message: 'Outfit deleted successfully' });
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: 'sqlite' });
});

// --- Google Programmable Search Engine (PSE) ---

app.get('/api/shop/search', async (req, res) => {
  const query = req.query.q;
  const start = req.query.start || 1;
  const gender = req.query.gender; // 'men', 'women', or undefined

  if (!query) {
    return res.status(400).json({ error: 'Missing query parameter' });
  }

  const API_KEY = process.env.GOOGLE_SEARCH_API_KEY;
  const CX = process.env.GOOGLE_SEARCH_ENGINE_ID;

  if (!API_KEY || !CX) {
    console.error('Missing Google Search API keys');
    return res.status(500).json({ error: 'Search configuration missing on server' });
  }

  // 1. Construct Query
  let enhancedQuery = query;
  if (gender && gender !== 'all') {
    const genderTerm = gender === 'men' ? 'mens' : (gender === 'women' ? 'womens' : gender);
    enhancedQuery += ` ${genderTerm}`;
  }

  let isCancelled = false;

  // Helper to fetch and filter one page
  const fetchAndFilter = async (startIndex) => {
    // Request 8 results per page as per user requirement
    if (isCancelled) return { items: [], nextStartIndex: null };
    const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${API_KEY}&cx=${CX}&q=${encodeURIComponent(enhancedQuery)}&searchType=image&start=${startIndex}&num=8`;
    const response = await fetch(searchUrl);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Google Search API error');
    }

    let items = (data.items || []).map(item => ({
      title: item.title,
      link: item.image?.contextLink || item.link,
      snippet: item.snippet,
      image: item.link,
      images: [item.link],
      price: '',
      source: new URL(item.image?.contextLink || item.link).hostname
    })).filter(item => item.image);

    // YOLOv8 Filtering
    if (req.query.clothingOnly === 'true' && items.length > 0) {
      if (isCancelled) return { items: [], nextStartIndex: null };
      console.error(`!!! APPLYING YOLOv8 FILTERING (Start: ${startIndex}) !!!`);
      const imageUrls = items.map(r => r.image);
      try {
        const pyRes = await fetch(`http://localhost:${PYTHON_PORT}/filter`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ urls: imageUrls })
        });
        if (pyRes.ok) {
          const filteredUrls = await pyRes.json();
          const initialCount = items.length;
          items = items.filter(item => filteredUrls.includes(item.image));
          console.error(`!!! YOLOv8 FILTERED: ${initialCount} -> ${items.length} images !!!`);
        }
      } catch (err) {
        console.error('YOLOv8 filtering failed:', err);
      }
    }

    const nextStartIndex = (data.queries && data.queries.nextPage && data.queries.nextPage[0]) ? data.queries.nextPage[0].startIndex : null;
    return { items, nextStartIndex };
  };

  try {
    let allResults = [];
    let currentStart = parseInt(start) || 1;
    let pagesFetched = 0;
    const MAX_PAGES = req.query.clothingOnly === 'true' ? 3 : 1; // Only loop if filtering
    const MIN_RESULTS = 12; // Increased to support strict block-of-8 buffering
    let nextStartIndex = null;
    // was let isCancelled = false; - moved to outer scope


    req.on('close', () => {
      isCancelled = true;
      console.log('Request cancelled by client. Stopping search loop.');
    });

    while (pagesFetched < MAX_PAGES) {
      if (isCancelled) break;

      const { items, nextStartIndex: next } = await fetchAndFilter(currentStart);

      if (isCancelled) break;

      allResults = [...allResults, ...items];
      pagesFetched++;
      currentStart = next;
      nextStartIndex = next; // Update for final response

      if (!currentStart || allResults.length >= MIN_RESULTS) {
        break;
      }
    }

    if (isCancelled) {
      return; // Don't send response if cancelled
    }

    res.json({
      results: allResults,
      hasNextPage: !!nextStartIndex,
      nextPageStart: nextStartIndex
    });

  } catch (error) {
    console.error('Search proxy error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/user/closet/add-external', async (req, res) => {
  try {
    const { imageUrl, category, link, name } = req.body;
    if (!imageUrl || !category) {
      return res.status(400).json({ error: 'Missing imageUrl or category' });
    }

    // 1. Download the image
    // Add User-Agent to avoid 403 Forbidden from some sites
    const response = await fetch(imageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) {
      console.error(`Failed to download image: ${response.status} ${response.statusText}`);
      throw new Error(`Failed to download external image: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 2. Upload to GCS (Directly, no background removal)
    const contentType = 'image/jpeg'; // Assuming JPEG from download, or could detect
    const finalFilename = `user_uploads/${Date.now()}_external.jpg`;

    // 3. Upload to GCS
    const file = bucket.file(finalFilename);
    await file.save(buffer, {
      metadata: { contentType },
    });

    // 4. Get Public URL
    const publicUrl = `https://storage.googleapis.com/${BUCKET_NAME}/${finalFilename}`;
    const itemName = name || "Custom Item";

    // 4. Save to DB
    db.run(
      'INSERT INTO user_closet (user_id, image_url, category, link, name) VALUES (1, ?, ?, ?, ?)',
      [publicUrl, category, link, itemName],
      function (err) {
        if (err) {
          console.error('DB Error:', err);
          return res.status(500).json({ error: 'Failed to save to database' });
        }
        res.json({ id: this.lastID, image: publicUrl, category, link, name: itemName });
      }
    );

  } catch (error) {
    console.error('Add external item error:', error);
    if (error.cause) console.error('Cause:', error.cause);
    res.status(500).json({ error: error.message, cause: error.cause });
  }
});

app.delete('/api/user/closet/:id', (req, res) => {
  const { id } = req.params;
  // In a real app, we should check if the item belongs to the user (user_id = 1)
  db.run('DELETE FROM user_closet WHERE id = ?', [id], function (err) {
    if (err) {
      console.error('Error deleting item:', err);
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json({ message: 'Item deleted successfully' });
  });
});

// --- YOLOv8 Server Management ---
let pythonServerProcess = null;
const PYTHON_PORT = 5001;

const startPythonServer = () => {
  const { spawn } = require('child_process');
  const pythonScript = path.join(__dirname, 'scripts', 'filter_server.py');
  const pythonPath = path.join(__dirname, '.venv', 'bin', 'python');

  console.log('Starting YOLOv8 Python server...');
  // Add error handling to prevent main server crash
  try {
    pythonServerProcess = spawn(pythonPath, [pythonScript, PYTHON_PORT.toString()]);

    pythonServerProcess.stdout.on('data', (data) => {
      console.log(`[Python]: ${data}`);
    });

    pythonServerProcess.stderr.on('data', (data) => {
      console.error(`[Python Error]: ${data}`);
    });

    pythonServerProcess.on('close', (code) => {
      console.log(`Python server exited with code ${code}`);
    });

    pythonServerProcess.on('error', (err) => {
      console.error('Failed to start Python server:', err);
    });
  } catch (e) {
    console.error('Failed to spawn python process:', e);
  }
};

// Start Python server
startPythonServer();

// Cleanup on exit
process.on('SIGINT', () => {
  if (pythonServerProcess) {
    console.log('Stopping Python server...');
    pythonServerProcess.kill();
  }
  process.exit();
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
