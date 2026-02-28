import sys
import json
import requests
import base64
from io import BytesIO
from PIL import Image
from ultralytics import YOLO
import logging
from flask import Flask, request, jsonify

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

app = Flask(__name__)

# Load model globally on startup
try:
    logging.info("Loading YOLOv8 model...")
    model = YOLO("yolov8n.pt")
    logging.info("YOLOv8 model loaded successfully.")
except Exception as e:
    logging.error(f"Failed to load YOLO model: {e}")
    sys.exit(1)

@app.route('/filter', methods=['POST'])
def filter_images():
    data = request.get_json()
    if not data or 'urls' not in data:
        return jsonify({'error': 'Missing urls'}), 400

    image_urls = data['urls']
    safe_urls = []
    
    # Tuning: Confidence threshold
    CONF_THRESHOLD = 0.5

    from concurrent.futures import ThreadPoolExecutor, as_completed

    def process_url(url):
        try:
            # Download image
            response = requests.get(url, timeout=5, headers={'User-Agent': 'Mozilla/5.0'})
            if response.status_code != 200:
                logging.warning(f"Failed to download {url}: {response.status_code}")
                return None

            img = Image.open(BytesIO(response.content))

            # Run inference
            results = model(img, verbose=False)

            # Check for 'person' class (class id 0 in COCO)
            has_person = False
            for result in results:
                for box in result.boxes:
                    if int(box.cls) == 0:
                        conf = float(box.conf)
                        if conf > CONF_THRESHOLD:
                            has_person = True
                            logging.info(f"Person detected in {url} (Conf: {conf:.2f})")
                            break
                if has_person:
                    break

            if not has_person:
                return url
            else:
                logging.info(f"Filtered out: {url}")
                return None

        except Exception as e:
            logging.error(f"Error processing {url}: {e}")
            return None

    # Use ThreadPoolExecutor to process images in parallel
    # Max workers = 10 (since we usually process batches of 10)
    with ThreadPoolExecutor(max_workers=10) as executor:
        futures = [executor.submit(process_url, url) for url in image_urls]
        for future in as_completed(futures):
            result = future.result()
            if result:
                safe_urls.append(result)

    return jsonify(safe_urls)

@app.route('/collage', methods=['POST'])
def create_collage():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'Missing data'}), 400

    # content is expected to be base64 strings
    top_b64 = data.get('topImage')
    bottom_b64 = data.get('bottomImage')
    footwear_b64 = data.get('footwearImage')
    
    # Optional person image to put on the side? For now, we stick to clothing only as per plan.
    
    images = []
    
    def decode_img(b64_str):
        if not b64_str: return None
        try:
            # Handle data:image/jpeg;base64, prefix if present
            if ',' in b64_str:
                b64_str = b64_str.split(',')[1]
            return Image.open(BytesIO(base64.b64decode(b64_str)))
        except Exception as e:
            logging.error(f"Error decoding image: {e}")
            return None

    top_img = decode_img(top_b64)
    bottom_img = decode_img(bottom_b64)
    footwear_img = decode_img(footwear_b64)

    # Canvas settings
    W, H = 768, 1024 # 3:4 aspect ratio
    bg_color = (255, 255, 255)
    canvas = Image.new('RGB', (W, H), bg_color)
    
    # Layout Strategy: Vertical Stack with padding
    # Top: Takes up top %
    # Bottom: Middle
    # Shoes: Bottom
    
    padding = 20
    
    # Helper to resize and center
    def paste_centered(img, y_start, available_height):
        if not img: return
        
        # Calculate scaling to fit within Width-2*padding and available_height
        target_w = W - 2*padding
        target_h = available_height - 2*padding
        
        ratio = min(target_w / img.width, target_h / img.height)
        new_size = (int(img.width * ratio), int(img.height * ratio))
        img_resized = img.resize(new_size, Image.Resampling.LANCZOS)
        
        x_offset = (W - img_resized.width) // 2
        y_center = y_start + (available_height - img_resized.height) // 2
        
        # If image has alpha (RGBA), resize and paste with mask
        if img_resized.mode == 'RGBA':
            canvas.paste(img_resized, (x_offset, y_center), img_resized)
        else:
            canvas.paste(img_resized, (x_offset, y_center))

    # Divide height roughly: Top (40%), Bottom (40%), Shoes (20%)
    # Or adjust based on what we have
    
    if top_img and bottom_img and footwear_img:
        paste_centered(top_img, 0, int(H * 0.40))
        paste_centered(bottom_img, int(H * 0.40), int(H * 0.40))
        paste_centered(footwear_img, int(H * 0.80), int(H * 0.20))
    elif top_img and bottom_img:
        paste_centered(top_img, 0, int(H * 0.50))
        paste_centered(bottom_img, int(H * 0.50), int(H * 0.50))
    else:
        # Fallback for weird combos, just basic stack
        cur_y = 0
        items = [x for x in [top_img, bottom_img, footwear_img] if x]
        if items:
            h_per_item = H // len(items)
            for i, img in enumerate(items):
                paste_centered(img, i * h_per_item, h_per_item)

    # Convert to base64
    buffered = BytesIO()
    canvas.save(buffered, format="JPEG", quality=90)
    img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
    
    return jsonify({
        'image': img_str,
        'mimeType': 'image/jpeg'
    })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})

if __name__ == "__main__":
    port = 5001
    if len(sys.argv) > 1:
        port = int(sys.argv[1])
    app.run(host='0.0.0.0', port=port)
