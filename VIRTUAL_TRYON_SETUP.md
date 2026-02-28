# Virtual Try-On API Setup Guide

Complete setup instructions for the two-stage AI virtual try-on app.

## Prerequisites

- Google Cloud account with billing enabled
- gcloud CLI installed
- Gemini API key

---

## Step 1: Install gcloud CLI

**Mac (Homebrew):**
```bash
brew install google-cloud-sdk
```

**Or download from:**  
https://cloud.google.com/sdk/docs/install

**Verify installation:**
```bash
gcloud --version
```

---

## Step 2: Create Google Cloud Project

**Option A - Use existing project:**
```bash
gcloud projects list
gcloud config set project YOUR_PROJECT_ID
```

**Option B - Create new project:**
```bash
gcloud projects create virtual-tryon-app --name="Virtual Try-On"
gcloud config set project virtual-tryon-app
```

---

## Step 3: Enable Required APIs

```bash
# Enable Vertex AI API (for Virtual Try-On)
gcloud services enable aiplatform.googleapis.com
```

Or enable via console:
- https://console.cloud.google.com/apis/library/aiplatform.googleapis.com

---

## Step 4: Enable Billing

**REQUIRED** - Virtual Try-On needs paid account:

1. Go to https://console.cloud.google.com/billing
2. Link billing account to your project
3. New users get $300 free credits (90 days)!

**Pricing:**
- Virtual Try-On: ~$0.25 per image
- Gemini (accessories): ~$0.10 per image
- Total per outfit: ~$0.35

---

## Step 5: Authenticate

```bash
# Login to gcloud
gcloud auth login

# Verify authentication works
gcloud auth print-access-token
```

You should see a long token string.

---

## Step 6: Get Gemini API Key

1. Go to https://aistudio.google.com/app/apikey
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the key

---

## Step 7: Configure .env File

Create `.env` in project root:

```env
# Google Cloud Configuration (for Virtual Try-On - Stage 1)
GOOGLE_CLOUD_PROJECT_ID=your-project-id-here
GOOGLE_CLOUD_REGION=us-central1

# Gemini API (for accessories - Stage 2)
GEMINI_API_KEY=your-gemini-api-key-here
```

**Supported Regions:**
- `us-central1` (recommended)
- `europe-west4`
- `asia-southeast1`

---

## Step 8: Install & Run

```bash
# Install dependencies
npm install

# Optional: Download fashion dataset (44k items)
python3 download_dataset.py

# Start server (handles dataset + auth)
npm run server

# In another terminal, start app
npm start
```

Press `w` to open in web browser.

---

## Usage

### Two-Stage Generation:

**Stage 1: Clothing (Virtual Try-On API)**
1. Upload your photo
2. Select clothing type: Top, Dress, Skirt, or Pants
3. Search and add ONE clothing item

**Stage 2: Accessories (Gemini API - Optional)**
4. Add accessories: shoes, hats, jewelry, bags, etc.
5. Click "Generate Outfit"

**What Happens:**
- Stage 1: Virtual Try-On creates you wearing the clothing (excellent face preservation)
- Stage 2: Gemini adds accessories to Stage 1 result (if any)
- Result: Final image with both clothing and accessories!

---

## Troubleshooting

### "gcloud command not found"
- Restart terminal after installing gcloud
- Or run: `source ~/.zshrc` (Mac) / `source ~/.bashrc` (Linux)

### "Failed to get auth token"
```bash
gcloud auth login
gcloud auth application-default login
gcloud auth print-access-token
```

### "Permission denied" or "API not enabled"
```bash
gcloud services enable aiplatform.googleapis.com
```

### "Billing not enabled"
- Go to https://console.cloud.google.com/billing
- Link billing account (required)
- New users get $300 free credits

### "Invalid project ID"
```bash
gcloud projects list
```
Update `.env` with correct PROJECT_ID from the list.

### "GEMINI_API_KEY not configured"
- Check `.env` has `GEMINI_API_KEY=...`
- Get key from https://aistudio.google.com/app/apikey
- Restart app after updating `.env`

### Accessories not added
- Check console for Gemini API errors
- Verify GEMINI_API_KEY is valid
- If missing, app will use Virtual Try-On result only

---

## Cost Management

**Monitor usage:**
- https://console.cloud.google.com/billing/reports

**Set budget alerts:**
- https://console.cloud.google.com/billing/budgets

**Estimated costs:**
- Virtual Try-On: $0.25/image
- Gemini (accessories): $0.10/image
- 10 complete outfits = ~$3.50
- $300 free credits = ~850 outfits!

---

## API Capabilities & Limitations

### Virtual Try-On API (Stage 1)

**✅ Supported:**
- Tops (shirts, t-shirts, blouses, jackets)
- Dresses
- Skirts
- Pants (jeans, trousers)

**❌ NOT Supported:**
- Shoes/Footwear
- Hats/Headwear
- Jewelry/Accessories
- Swimwear

**Limitations:**
- ONE clothing item per request
- Person must be visible in photo
- Front-facing works best

### Gemini API (Stage 2)

**✅ Supported:**
- Shoes
- Hats
- Jewelry
- Bags
- Sunglasses
- Any accessories

**Limitations:**
- Face preservation not as good as Virtual Try-On
- Best used for accessories only, not primary clothing

---

## Why Two-Stage Approach?

**Virtual Try-On API:**
- Excellent face preservation
- Purpose-built for clothing
- Limited to specific garment types

**Gemini API:**
- Flexible - works with any item
- Good for accessories
- Weaker face preservation

**Combined:**
- Use Virtual Try-On for clothing (best quality)
- Use Gemini to add accessories
- Best of both worlds!

---

## Production Deployment

For production apps, use service account instead of user auth:

```bash
# Create service account
gcloud iam service-accounts create virtual-tryon-sa

# Grant permissions
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:virtual-tryon-sa@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/aiplatform.user"

# Create key
gcloud iam service-accounts keys create key.json \
  --iam-account=virtual-tryon-sa@YOUR_PROJECT_ID.iam.gserviceaccount.com

# Use in app
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json
```

---

## Support & Resources

- **Vertex AI Docs:** https://cloud.google.com/vertex-ai/docs
- **Virtual Try-On Reference:** https://cloud.google.com/vertex-ai/generative-ai/docs/model-reference/virtual-try-on
- **Gemini API Docs:** https://ai.google.dev/docs
- **Pricing:** https://cloud.google.com/vertex-ai/pricing

---

## Next Steps

1. Test with different clothing items
2. Experiment with accessories
3. Monitor usage and costs
4. Optimize image sizes for faster processing
5. Consider caching results

Enjoy creating realistic virtual try-ons! 🎉
