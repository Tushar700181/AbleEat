# vision_api_key_fallback.py
import os
import base64
import requests
from PIL import Image, ImageDraw
import math

API_KEY = os.environ.get("VISION_API_KEY", "")  # set in your environment, never commit keys
VISION_URL = f"https://vision.googleapis.com/v1/images:annotate?key={API_KEY}"
CROPS_DIR = "crops"
os.makedirs(CROPS_DIR, exist_ok=True)


def load_base64(path):
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def call_vision_api(image_base64, features):
    request_body = {"requests": [{"image": {"content": image_base64}, "features": features}]}
    resp = requests.post(VISION_URL, json=request_body)
    resp.raise_for_status()
    return resp.json()["responses"][0]


def detect_objects(image_base64):
    features = [{"type": "OBJECT_LOCALIZATION", "maxResults": 50}]
    res = call_vision_api(image_base64, features)
    # debug: return full object list
    return res.get("localizedObjectAnnotations", []), res


def detect_text_full(image_base64):
    # request text detection including fullTextAnnotation and textAnnotations
    features = [{"type": "DOCUMENT_TEXT_DETECTION", "maxResults": 50}]
    res = call_vision_api(image_base64, features)
    return res.get("textAnnotations", []), res


def detect_logo(image_base64):
    features = [{"type": "LOGO_DETECTION", "maxResults": 10}]
    res = call_vision_api(image_base64, features)
    return [l["description"] for l in res.get("logoAnnotations", [])]


def web_info(image_base64):
    features = [{"type": "WEB_DETECTION", "maxResults": 10}]
    res = call_vision_api(image_base64, features)
    try:
        return res["webDetection"].get("bestGuessLabels", [])[0].get("label")
    except Exception:
        return None


def bbox_from_normalized(verts, img_w, img_h):
    # verts: list of dicts {x:..., y:...} normalized [0,1]
    xs = [v.get("x", 0) * img_w for v in verts]
    ys = [v.get("y", 0) * img_h for v in verts]
    x_min, x_max = int(min(xs)), int(max(xs))
    y_min, y_max = int(min(ys)), int(max(ys))
    # clamp
    x_min = max(0, x_min)
    y_min = max(0, y_min)
    return x_min, y_min, x_max, y_max


def bbox_from_poly(poly):
    # poly: list of {'x':..,'y':..} absolute pixel coords
    xs = [p["x"] for p in poly]
    ys = [p["y"] for p in poly]
    return int(min(xs)), int(min(ys)), int(max(xs)), int(max(ys))


def iou(boxA, boxB):
    # boxes are (x1,y1,x2,y2)
    xA = max(boxA[0], boxB[0])
    yA = max(boxA[1], boxB[1])
    xB = min(boxA[2], boxB[2])
    yB = min(boxA[3], boxB[3])
    interW = max(0, xB - xA)
    interH = max(0, yB - yA)
    interArea = interW * interH
    areaA = max(1, (boxA[2] - boxA[0]) * (boxA[3] - boxA[1]))
    areaB = max(1, (boxB[2] - boxB[0]) * (boxB[3] - boxB[1]))
    union = areaA + areaB - interArea
    return interArea / union if union > 0 else 0.0


def merge_boxes(boxes, iou_thresh=0.02, proximity_px=30):
    """
    Simple greedy merging:
    - if boxes overlap (IoU > iou_thresh) OR are close (distance between centers < proximity_px),
      merge them.
    """
    if not boxes:
        return []
    boxes = boxes.copy()
    merged = []
    while boxes:
        base = boxes.pop(0)
        bx1, by1, bx2, by2 = base
        bcx = (bx1 + bx2) / 2
        bcy = (by1 + by2) / 2
        changed = True
        while changed:
            changed = False
            to_remove = None
            for i, other in enumerate(boxes):
                ox1, oy1, ox2, oy2 = other
                # IoU check
                if iou(base, other) > iou_thresh:
                    # merge
                    nx1 = min(base[0], other[0])
                    ny1 = min(base[1], other[1])
                    nx2 = max(base[2], other[2])
                    ny2 = max(base[3], other[3])
                    base = (nx1, ny1, nx2, ny2)
                    boxes.pop(i)
                    changed = True
                    break
                # proximity check (center distance)
                ocx = (ox1 + ox2) / 2
                ocy = (oy1 + oy2) / 2
                dist = math.hypot(bcx - ocx, bcy - ocy)
                if dist <= proximity_px:
                    nx1 = min(base[0], other[0])
                    ny1 = min(base[1], other[1])
                    nx2 = max(base[2], other[2])
                    ny2 = max(base[3], other[3])
                    base = (nx1, ny1, nx2, ny2)
                    boxes.pop(i)
                    changed = True
                    break
        merged.append(base)
    return merged


def crop_and_save_boxes(image_path, boxes):
    im = Image.open(image_path).convert("RGB")
    saved = []
    for i, (x1, y1, x2, y2) in enumerate(boxes):
        # clamp
        x1 = max(0, x1)
        y1 = max(0, y1)
        x2 = min(im.width - 1, x2)
        y2 = min(im.height - 1, y2)
        if x2 <= x1 or y2 <= y1:
            continue
        crop = im.crop((x1, y1, x2, y2))
        path = os.path.join(CROPS_DIR, f"fallback_crop_{i}.jpg")
        crop.save(path, quality=90)
        saved.append((path, (x1, y1, x2, y2)))
    return saved


def process_crop(path):
    b64 = load_base64(path)
    return {
        "file": path,
        "ocr": (lambda: call_vision_api(b64, [{"type": "TEXT_DETECTION"}]).get("textAnnotations", [{}])[0].get("description", ""))(),
        "doc_ocr": (lambda: call_vision_api(b64, [{"type": "DOCUMENT_TEXT_DETECTION"}]).get("fullTextAnnotation", {}).get("text", ""))(),
        "logos": detect_logo(b64),
        "web_guess": web_info(b64)
    }


if __name__ == "__main__":
    IMAGE_PATH = os.path.join(os.path.dirname(__file__), "test2.png")
    if not os.path.exists(IMAGE_PATH):
        print("Image not found:", IMAGE_PATH)
        raise SystemExit(1)

    print("Loading image and converting to base64...")
    img_b64 = load_base64(IMAGE_PATH)

    # 1) Try object localization first
    print("Calling OBJECT_LOCALIZATION ...")
    objects, raw_obj_resp = detect_objects(img_b64)
    print("Raw object localization response (sample):")
    # print a reduced debug view
    for i, o in enumerate(objects[:10]):
        print(f" {i}: name={o.get('name')} score={o.get('score'):.3f} verts={o.get('boundingPoly', {}).get('normalizedVertices')}")
    print(f"Total localized objects: {len(objects)}")

    boxes = []
    # Convert normalized boxes to pixel boxes
    if objects:
        # compute image dims
        with Image.open(IMAGE_PATH) as im:
            img_w, img_h = im.size
        for o in objects:
            verts = o.get("boundingPoly", {}).get("normalizedVertices", [])
            if len(verts) >= 4:
                try:
                    x1, y1, x2, y2 = bbox_from_normalized(verts, img_w, img_h)
                    boxes.append((x1, y1, x2, y2))
                except Exception:
                    continue

    # Filter product-like names OR accept everything (we'll fallback if boxes empty)
    product_like = []
    for o, box in zip(objects, boxes):
        name = o.get("name", "").lower()
        if name in ["bottle", "box", "food", "container", "packaged goods", "grocery"]:
            product_like.append(box)

    # Use product_like if non-empty, else use all boxes if any
    use_boxes = product_like if product_like else boxes

    # 2) If no object-localization boxes, fallback to text-detection clusters
    if not use_boxes:
        print("No object-localization boxes found or none product-like. Falling back to text-detection bounding boxes...")
        text_annotations, raw_text_resp = detect_text_full(img_b64)
        # text_annotations[0] often is the full combined text; subsequent entries are individual words/symbols
        print("Text annotation count:", len(text_annotations))
        word_boxes = []
        with Image.open(IMAGE_PATH) as im:
            img_w, img_h = im.size
        for i, ta in enumerate(text_annotations[1:]):  # skip index 0 full text
            poly = ta.get("boundingPoly", {}).get("vertices", [])
            if not poly:
                continue
            # vertices may have missing x/y (then treat as 0)
            poly_fixed = [{"x": v.get("x", 0), "y": v.get("y", 0)} for v in poly]
            x1, y1, x2, y2 = bbox_from_poly(poly_fixed)
            # small boxes can be ignored
            if (x2 - x1) < 8 or (y2 - y1) < 8:
                continue
            word_boxes.append((x1, y1, x2, y2))
        print("Word-level boxes:", len(word_boxes))
        # Merge word boxes into product-level regions
        merged = merge_boxes(word_boxes, iou_thresh=0.01, proximity_px=max(30, int(min(img_w, img_h) * 0.03)))
        print("Merged into regions:", len(merged))
        use_boxes = merged

    if not use_boxes:
        print("No candidate boxes found even after fallback. Consider increasing image resolution or taking a closer photo.")
        raise SystemExit(1)

    # final crop & save
    saved = crop_and_save_boxes(IMAGE_PATH, use_boxes)
    print(f"Saved {len(saved)} crops in '{CROPS_DIR}/'")

    # Process each crop (OCR/Logo/Web) and print
    for path, bbox in saved:
        print("\n--- Crop:", path, "bbox:", bbox)
        info = process_crop(path)
        print("OCR (text_detection):", info["ocr"][:300].replace("\n", "\\n"))
        print("DOC OCR (document_text_detection) (first 300 chars):")
        print((info["doc_ocr"] or "")[:300].replace("\n", "\\n"))
        print("Logos:", info["logos"])
        print("Web guess:", info["web_guess"])
    print("\n✅ Done.")
