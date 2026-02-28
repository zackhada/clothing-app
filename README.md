# AI Virtual Try-On App

Two-stage virtual try-on using Google Cloud Virtual Try-On API (clothing) + Gemini API (accessories).

## Features

- **Virtual Try-On for Clothing** - Excellent face preservation
  - Tops, Dresses, Skirts, Pants
- **AI Accessories Addition** - Add shoes, hats, jewelry, bags
- **Fashion Dataset Search** - 44k+ items from Kaggle
- Cross-platform (iOS, Android, Web)

## How It Works

**Stage 1:** Virtual Try-On API puts clothing on you (face preserved)  
**Stage 2:** Gemini API adds accessories to the result (if any)

## Quick Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Install Google Cloud SDK
```bash
brew install google-cloud-sdk  # Mac
```

### 3. Setup Google Cloud
```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable aiplatform.googleapis.com
```

Enable billing at: https://console.cloud.google.com/billing

### 4. Configure .env
```env
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_REGION=us-central1
GEMINI_API_KEY=your-gemini-api-key
```

Get Gemini API key: https://aistudio.google.com/app/apikey

### 5. Download Fashion Dataset (Optional)
```bash
python3 download_dataset.py
```

### 6. Run
```bash
# Terminal 1
npm run server

# Terminal 2
npm start
```

Press `w` for web browser.

## Usage

1. Upload your photo
2. Select clothing type (Top/Dress/Skirt/Pants)
3. Search and add ONE clothing item
4. Add accessories (optional): shoes, hats, jewelry, etc.
5. Click "Generate Outfit"
6. Wait for two-stage generation
7. View result!

## API Costs

- Virtual Try-On: ~$0.25/generation
- Gemini: ~$0.10/generation (accessories)
- New Google Cloud users: $300 free credits

## Documentation

See [VIRTUAL_TRYON_SETUP.md](VIRTUAL_TRYON_SETUP.md) for detailed setup instructions.

## Requirements

- Node.js 18+
- Google Cloud SDK (gcloud CLI)
- Google Cloud account with billing enabled
- Expo CLI

## Tech Stack

- React Native + Expo
- Google Cloud Virtual Try-On API (Vertex AI)
- Google Gemini 2.0 Flash API
- Node.js + Express (dataset server + auth)
- Kaggle fashion dataset (44k products)

## License

MIT
