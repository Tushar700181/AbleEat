import os
import base64
import json
import re
import requests

API_KEY = os.environ.get("VISION_API_KEY", "")  # set in your environment, never commit keys
IMAGE_PATH = os.path.join(os.path.dirname(__file__), "test2.png")

def call_vision_ocr(image_path):
    # Base64 encode the image
    with open(image_path, "rb") as img:
        content = base64.b64encode(img.read()).decode("utf-8")

    url = f"https://vision.googleapis.com/v1/images:annotate?key={API_KEY}"

    payload = {
        "requests": [{
            "image": {"content": content},
            "features": [{"type": "TEXT_DETECTION"}]
        }]
    }

    response = requests.post(url, json=payload)
    return response.json()

def extract_product_names(ocr_text):
    """
    Simple heuristic filters. You can expand this later.
    - Keeps words with capital letters (brand-like)
    - Removes numeric-only lines
    - Removes very short words
    """
    lines = [l.strip() for l in ocr_text.split("\n") if l.strip()]

    product_candidates = []
    for line in lines:
        if len(line) < 3:
            continue
        if re.match(r"^[0-9\s]+$", line):
            continue
        if re.match(r"^[A-Za-z].*", line):
            product_candidates.append(line)

    # Deduplicate while preserving order
    seen = set()
    products = []
    for p in product_candidates:
        if p.lower() not in seen:
            products.append(p)
            seen.add(p.lower())

    return products


# MAIN EXECUTION
data = call_vision_ocr(IMAGE_PATH)

# Extract OCR text block
ocr_text = ""
try:
    ocr_text = data["responses"][0]["fullTextAnnotation"]["text"]
except:
    print("No text found.")
    exit()

# Extract product names
products = extract_product_names(ocr_text)

print("\n======= PRODUCT NAMES DETECTED =======")
for p in products:
    print(p)
