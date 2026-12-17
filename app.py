import hashlib
import html
import json
import math
import os
import random
import tempfile
import time
import uuid
from collections import defaultdict
from datetime import datetime

import numpy as np
import streamlit as st
import torch
import torch.nn as nn
from PIL import Image, ImageDraw, ImageFont, ImageOps
from torchvision import models, transforms

try:
    import cv2
    HAS_CV2 = True
except ImportError:
    HAS_CV2 = False

try:
    from ultralytics import YOLO
    HAS_ULTRALYTICS = True
except ImportError:
    HAS_ULTRALYTICS = False

st.set_page_config(
    page_title="Chẩn đoán bệnh cây trồng AI",
    page_icon="🌿",
    layout="wide",
)

# ================= DESIGN SYSTEM (60-30-10, 8pt Grid, WCAG AA) =================
st.markdown(
    """
    <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    :root {
        --bg-page: #F8FAFC;
        --bg-surface: #FFFFFF;
        --border-subtle: #E2E8F0;
        --text-primary: #0F172A;
        --text-secondary: #475569;
        --accent: #15803D;
        --accent-hover: #166534;
        --accent-active: #14532D;
        --focus-ring: rgba(21, 128, 61, 0.35);

        --sem-healthy: #16A34A;
        --sem-healthy-bg: #F0FDF4;
        --sem-suspect: #D97706;
        --sem-suspect-bg: #FFFBEB;
        --sem-disease: #DC2626;
        --sem-disease-bg: #FEF2F2;
        --sem-nonleaf: #64748B;
        --sem-nonleaf-bg: #F1F5F9;

        --sp-1: 8px;
        --sp-2: 16px;
        --sp-3: 24px;
        --radius-md: 8px;
        --radius-lg: 12px;
    }

    html, body, [class*="css"] {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        color: var(--text-primary);
    }

    .stApp {
        background-color: var(--bg-page);
    }

    .block-container {
        max-width: 1280px !important;
        padding: 24px 48px 32px 48px !important;
    }
    @media (max-width: 1024px) {
        .block-container { padding: 16px 24px 24px 24px !important; }
    }
    @media (max-width: 640px) {
        .block-container { padding: 12px 16px 24px 16px !important; }
    }

    /* Header Bar */
    .app-header {
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-lg);
        padding: 16px 24px;
        margin-bottom: 16px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
    }
    .app-header-title {
        font-size: 22px;
        font-weight: 700;
        color: var(--text-primary);
        margin: 0;
        line-height: 1.25;
    }
    .app-header-sub {
        font-size: 13px;
        color: var(--text-secondary);
        margin: 4px 0 0 0;
    }
    .header-badges {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }
    .header-badge {
        display: inline-flex;
        align-items: center;
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        background: var(--bg-page);
        border: 1px solid var(--border-subtle);
        color: var(--text-primary);
    }
    .header-badge-accent {
        background: #F0FDF4;
        border-color: #BBF7D0;
        color: #15803D;
    }

    /* Result Card & Status Pills */
    .status-pill {
        display: inline-block;
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.02em;
        margin-bottom: 8px;
    }
    .pill-healthy { background: var(--sem-healthy-bg); color: var(--sem-healthy); border: 1px solid #BBF7D0; }
    .pill-suspect { background: var(--sem-suspect-bg); color: var(--sem-suspect); border: 1px solid #FDE68A; }
    .pill-disease { background: var(--sem-disease-bg); color: var(--sem-disease); border: 1px solid #FECACA; }
    .pill-nonleaf { background: var(--sem-nonleaf-bg); color: var(--sem-nonleaf); border: 1px solid #CBD5E1; }

    .result-title {
        font-size: 20px;
        font-weight: 700;
        color: var(--text-primary);
        margin: 4px 0 12px 0;
        line-height: 1.3;
    }
    .advice-box {
        background: #F8FAFC;
        border-left: 4px solid var(--accent);
        border-radius: 6px;
        padding: 12px 16px;
        margin: 12px 0;
        font-size: 14px;
        line-height: 1.5;
        color: var(--text-primary);
    }
    .advice-label {
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--accent);
        margin-bottom: 4px;
    }

    /* Empty State */
    .empty-state {
        background: var(--bg-surface);
        border: 1px dashed #CBD5E1;
        border-radius: var(--radius-lg);
        padding: 20px 24px;
        margin-top: 8px;
    }
    .empty-state-title {
        font-size: 15px;
        font-weight: 600;
        color: var(--text-primary);
        margin-bottom: 8px;
    }
    .empty-state ul {
        margin: 0;
        padding-left: 20px;
        color: var(--text-secondary);
        font-size: 14px;
        line-height: 1.6;
    }

    /* Cards & Sidebar */
    div[data-testid="stVerticalBlockBorderWrapper"] {
        background-color: var(--bg-surface) !important;
        border: 1px solid var(--border-subtle) !important;
        border-radius: var(--radius-lg) !important;
        padding: var(--sp-2) !important;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    section[data-testid="stSidebar"] {
        background-color: var(--bg-surface) !important;
        border-right: 1px solid var(--border-subtle) !important;
    }

    /* Navigation Tabs & Buttons (44px Touch Target) */
    button[data-baseweb="tab"] {
        min-height: 44px !important;
        padding: 8px 16px !important;
        font-weight: 600 !important;
        font-size: 14px !important;
    }
    div.stButton > button {
        min-height: 44px !important;
        padding: 0 20px !important;
        border-radius: var(--radius-md) !important;
        font-weight: 600 !important;
        font-size: 14px !important;
        transition: background-color 0.15s ease, transform 0.1s ease !important;
    }
    div.stButton > button[kind="primary"] {
        background-color: var(--accent) !important;
        border-color: var(--accent) !important;
        color: #FFFFFF !important;
    }
    div.stButton > button[kind="primary"]:hover {
        background-color: var(--accent-hover) !important;
        border-color: var(--accent-hover) !important;
    }
    div.stButton > button[kind="primary"]:active {
        background-color: var(--accent-active) !important;
        transform: scale(0.98) !important;
    }
    div.stButton > button:focus-visible {
        outline: 3px solid var(--focus-ring) !important;
        outline-offset: 2px !important;
    }
    div.stButton > button:disabled {
        opacity: 0.45 !important;
        cursor: not-allowed !important;
    }

    /* Responsive Media Sizing */
    div[data-testid="stVideo"] video {
        max-height: 360px !important;
        width: 100% !important;
        object-fit: contain;
        border-radius: var(--radius-md);
        background-color: #0F172A;
    }
    div[data-testid="stImage"] img {
        max-height: 340px !important;
        object-fit: contain;
        border-radius: var(--radius-md);
    }

    /* Metric Cards */
    div[data-testid="stMetric"] {
        background-color: var(--bg-page);
        border: 1px solid var(--border-subtle);
        padding: 12px 16px;
        border-radius: var(--radius-md);
    }
    </style>
    """,
    unsafe_allow_html=True,
)

# ================= CẤU HÌNH ĐƯỜNG DẪN (GIỮ NGUYÊN) =================
MODELS_DIR = "models_storage"
GATEKEEPER_MODEL_PATH = "gatekeeper_model.pth"
GATEKEEPER_CLASSES_PATH = "gatekeeper_classes.json"
HISTORY_DIR = "history"
HISTORY_THUMBS_DIR = os.path.join(HISTORY_DIR, "thumbs")
HISTORY_FILE = os.path.join(HISTORY_DIR, "history.json")

IMAGE_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])


# ================= QUẢN LÝ LỊCH SỬ =================
def load_history():
    if not os.path.exists(HISTORY_FILE):
        return []
    try:
        with open(HISTORY_FILE, "r", encoding="utf-8-sig") as f:
            return json.load(f)
    except Exception:
        return []


def save_history_entry(
    source,
    plant_name,
    engine_name,
    status,
    label,
    confidence,
    inference_ms,
    image=None,
    note="",
):
    os.makedirs(HISTORY_THUMBS_DIR, exist_ok=True)
    entry_id = uuid.uuid4().hex[:10]
    thumb_path = ""
    if image is not None:
        thumb = image.copy()
        thumb.thumbnail((240, 240))
        thumb_path = os.path.join(HISTORY_THUMBS_DIR, f"{entry_id}.jpg")
        thumb.convert("RGB").save(thumb_path, format="JPEG", quality=82)

    history = load_history()
    history.insert(0, {
        "id": entry_id,
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "source": source,
        "plant": plant_name,
        "engine": engine_name,
        "status": status,  # healthy | disease | suspect | non_leaf
        "label": label,
        "confidence": round(float(confidence) * 100, 2),
        "inference_ms": round(float(inference_ms), 1),
        "thumb_path": thumb_path,
        "note": note,
    })
    history = history[:200]
    with open(HISTORY_FILE, "w", encoding="utf-8") as f:
        json.dump(history, f, ensure_ascii=False, indent=2)


def clear_history():
    if os.path.exists(HISTORY_FILE):
        os.remove(HISTORY_FILE)
    if os.path.exists(HISTORY_THUMBS_DIR):
        for fname in os.listdir(HISTORY_THUMBS_DIR):
            fpath = os.path.join(HISTORY_THUMBS_DIR, fname)
            if os.path.isfile(fpath):
                try:
                    os.remove(fpath)
                except OSError:
                    pass


@st.dialog("Xác nhận xóa lịch sử")
def confirm_clear_history_dialog():
    st.write("Hành động này sẽ xóa vĩnh viễn toàn bộ lịch sử chẩn đoán và ảnh thu nhỏ đã lưu. Bạn có chắc chắn muốn tiếp tục?")
    c1, c2 = st.columns(2)
    with c1:
        if st.button("Hủy", use_container_width=True):
            st.rerun()
    with c2:
        if st.button("Xác nhận xóa", type="primary", use_container_width=True):
            clear_history()
            st.session_state["analysis_cache"] = {}
            st.toast("Đã xóa toàn bộ lịch sử chẩn đoán.")
            st.rerun()


# ================= NẠP MÔ HÌNH =================
def get_available_plants():
    plants = {}
    if not os.path.exists(MODELS_DIR):
        return plants

    for folder in sorted(os.listdir(MODELS_DIR)):
        folder_path = os.path.join(MODELS_DIR, folder)
        if not os.path.isdir(folder_path):
            continue

        info_path = os.path.join(folder_path, "info.json")
        cls_model_path = os.path.join(folder_path, "model.pth")
        yolo_model_path = os.path.join(folder_path, "yolo_best.pt")

        if os.path.exists(info_path) and (os.path.exists(cls_model_path) or os.path.exists(yolo_model_path)):
            try:
                with open(info_path, "r", encoding="utf-8-sig") as f:
                    info = json.load(f)
                info["_has_cls"] = os.path.exists(cls_model_path)
                info["_has_yolo"] = os.path.exists(yolo_model_path)
                info["_cls_path"] = cls_model_path
                info["_yolo_path"] = yolo_model_path
                plants[folder] = info
            except json.JSONDecodeError as e:
                st.warning(f"Lỗi định dạng dữ liệu cấu hình cây `{folder}`: {e}")

    return plants


@st.cache_resource
def load_mobilenet_model(model_path, num_classes):
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = models.mobilenet_v2(weights=None)
    model.classifier[1] = nn.Sequential(
        nn.Dropout(p=0.2),
        nn.Linear(model.last_channel, num_classes),
    )
    model.load_state_dict(torch.load(model_path, map_location=device, weights_only=True))
    model.to(device)
    model.eval()
    return model, device


@st.cache_resource
def load_yolo_model(yolo_path):
    return YOLO(yolo_path)


@st.cache_data
def load_gatekeeper_classes(classes_path):
    with open(classes_path, "r", encoding="utf-8-sig") as f:
        return json.load(f)


@st.cache_resource
def load_label_font(size=15):
    font_candidates = [
        "DejaVuSans-Bold.ttf",
        "DejaVuSans.ttf",
        "arialbd.ttf",
        "arial.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for path in font_candidates:
        try:
            return ImageFont.truetype(path, size=size)
        except OSError:
            continue
    return ImageFont.load_default()


# ================= SUY LUẬN & KHOANH VÙNG (GIỮ NGUYÊN LOGIC) =================
def check_is_leaf(image, gk_model, gk_device, gk_classes):
    tensor = IMAGE_TRANSFORM(image).unsqueeze(0).to(gk_device)
    with torch.inference_mode():
        outputs = gk_model(tensor)
        probs = torch.softmax(outputs, dim=1)[0]
    leaf_idx = gk_classes.index("la_cay")
    return float(probs[leaf_idx].item())


def predict_mobilenet(image, model, device, classes_info):
    t0 = time.perf_counter()
    tensor = IMAGE_TRANSFORM(image).unsqueeze(0).to(device)
    with torch.inference_mode():
        outputs = model(tensor)
        probs = torch.softmax(outputs, dim=1)[0]
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    top_k = min(3, len(classes_info))
    top_probs, top_indices = torch.topk(probs, top_k)

    results = []
    for prob, idx in zip(top_probs, top_indices):
        cls_item = classes_info[idx.item()]
        results.append({
            "id": cls_item["id"],
            "name": cls_item["name"],
            "healthy": cls_item.get("healthy", False),
            "advice": cls_item.get("advice", "Chưa có hướng dẫn chi tiết."),
            "confidence": float(prob.item()),
        })
    return results, elapsed_ms


def match_class_info(raw_label, classes_info):
    raw_low = str(raw_label).lower().strip()
    for item in classes_info:
        if item["id"].lower() == raw_low or item["name"].lower() == raw_low:
            return item
    is_healthy = "healthy" in raw_low or "khoe" in raw_low
    return {
        "id": str(raw_label),
        "name": str(raw_label).replace("___", " - ").replace("_", " "),
        "healthy": is_healthy,
        "advice": "Cây khỏe mạnh, tiếp tục chăm sóc bình thường."
        if is_healthy
        else "Đã phát hiện dấu hiệu bệnh. Hãy kiểm tra kỹ lá và xử lý kịp thời.",
    }


def predict_yolo(
    image,
    yolo_model,
    classes_info,
    suspect_thresh=0.35,
    disease_thresh=0.65,
    hide_healthy=False,
):
    """Chạy YOLO khoanh vùng từng lá, vẽ nhãn chính xác bằng draw.textbbox + TrueType font."""
    t0 = time.perf_counter()
    res = yolo_model.predict(image, conf=suspect_thresh, verbose=False)[0]
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    annotated = image.copy()
    draw = ImageDraw.Draw(annotated)
    font = load_label_font(size=max(14, int(min(annotated.width, annotated.height) * 0.03)))
    detections = []

    if res.boxes is not None and len(res.boxes) > 0:
        names = res.names
        for box in res.boxes:
            conf = float(box.conf[0].item())
            cls_idx = int(box.cls[0].item())
            raw_name = names.get(cls_idx, str(cls_idx)) if isinstance(names, dict) else names[cls_idx]
            info = match_class_info(raw_name, classes_info)
            is_healthy = info.get("healthy", False)

            if is_healthy:
                status = "healthy"
            elif conf >= disease_thresh:
                status = "disease"
            else:
                status = "suspect"

            x1, y1, x2, y2 = [int(v) for v in box.xyxy[0].tolist()]
            det = {
                "box": (x1, y1, x2, y2),
                "status": status,
                "name": info["name"],
                "id": info["id"],
                "healthy": is_healthy,
                "advice": info["advice"],
                "confidence": conf,
            }
            detections.append(det)

            if hide_healthy and is_healthy:
                continue

            if status == "healthy":
                color = (22, 163, 74)
                tag = f"Khoe ({conf * 100:.0f}%)"
            elif status == "disease":
                color = (220, 38, 38)
                tag = f"BENH: {info['id']} ({conf * 100:.0f}%)"
            else:
                color = (217, 119, 6)
                tag = f"NGHI VAN: {info['id']} ({conf * 100:.0f}%)"

            draw.rectangle([x1, y1, x2, y2], outline=color, width=3)

            # Tính kích thước nhãn chính xác bằng textbbox
            bbox = draw.textbbox((0, 0), tag, font=font)
            text_w = bbox[2] - bbox[0]
            text_h = bbox[3] - bbox[1]
            pad_x, pad_y = 6, 4
            box_h = text_h + pad_y * 2
            box_y1 = max(0, y1 - box_h)
            box_x2 = min(annotated.width, x1 + text_w + pad_x * 2)

            draw.rectangle([x1, box_y1, box_x2, box_y1 + box_h], fill=color)
            draw.text((x1 + pad_x, box_y1 + pad_y - bbox[1]), tag, fill=(255, 255, 255), font=font)

    return annotated, detections, elapsed_ms


def format_timestamp(seconds):
    mins = int(seconds // 60)
    secs = int(seconds % 60)
    return f"{mins:02d}:{secs:02d}"


def build_cache_key(raw_bytes, config_tuple):
    h = hashlib.sha256(raw_bytes)
    h.update(str(config_tuple).encode("utf-8"))
    return h.hexdigest()


# ================= PHÂN TÍCH 1 ẢNH (CÓ CACHE CHỐNG CHẠY LẠI & GHI TRÙNG) =================
def run_or_get_cached_analysis(
    raw_bytes,
    display_img,
    source_name,
    plant_key,
    plant_name,
    classes_info,
    engine_mode,
    cls_bundle,
    yolo_model,
    gk_bundle,
    suspect_thresh,
    disease_thresh,
    hide_healthy_mode,
):
    if "analysis_cache" not in st.session_state:
        st.session_state["analysis_cache"] = {}

    cfg = (
        source_name,
        plant_key,
        engine_mode,
        gk_bundle is not None,
        round(suspect_thresh, 2),
        round(disease_thresh, 2),
        hide_healthy_mode,
    )
    key = build_cache_key(raw_bytes, cfg)
    if key in st.session_state["analysis_cache"]:
        return st.session_state["analysis_cache"][key], False

    with st.spinner("Đang phân tích hình ảnh..."):
        if engine_mode == "yolo" and yolo_model is not None:
            annotated_img, detections, elapsed_ms = predict_yolo(
                display_img,
                yolo_model,
                classes_info,
                suspect_thresh=suspect_thresh,
                disease_thresh=disease_thresh,
                hide_healthy=hide_healthy_mode,
            )
            diseases = [d for d in detections if d["status"] == "disease"]
            suspects = [d for d in detections if d["status"] == "suspect"]
            healthies = [d for d in detections if d["status"] == "healthy"]

            if not detections:
                payload = {
                    "engine": "YOLO",
                    "image": annotated_img,
                    "status": "non_leaf",
                    "title": "Không phát hiện lá cây rõ nét",
                    "confidence": 0.0,
                    "elapsed_ms": elapsed_ms,
                    "advice": "Hãy đưa camera lại gần hơn, đặt 1 chiếc lá ở trung tâm khung hình và đảm bảo đủ ánh sáng.",
                    "details": [],
                    "leaf_prob": None,
                    "hide_healthy": hide_healthy_mode,
                }
            elif diseases:
                top_d = max(diseases, key=lambda x: x["confidence"])
                payload = {
                    "engine": "YOLO",
                    "image": annotated_img,
                    "status": "disease",
                    "title": top_d["name"],
                    "confidence": top_d["confidence"],
                    "elapsed_ms": elapsed_ms,
                    "advice": top_d["advice"],
                    "details": detections,
                    "leaf_prob": None,
                    "hide_healthy": hide_healthy_mode,
                }
            elif suspects:
                top_s = max(suspects, key=lambda x: x["confidence"])
                payload = {
                    "engine": "YOLO",
                    "image": annotated_img,
                    "status": "suspect",
                    "title": f"Nghi vấn: {top_s['name']}",
                    "confidence": top_s["confidence"],
                    "elapsed_ms": elapsed_ms,
                    "advice": top_s["advice"],
                    "details": detections,
                    "leaf_prob": None,
                    "hide_healthy": hide_healthy_mode,
                }
            else:
                top_h = max(healthies, key=lambda x: x["confidence"])
                payload = {
                    "engine": "YOLO",
                    "image": annotated_img,
                    "status": "healthy",
                    "title": top_h["name"],
                    "confidence": top_h["confidence"],
                    "elapsed_ms": elapsed_ms,
                    "advice": top_h["advice"],
                    "details": detections,
                    "leaf_prob": None,
                    "hide_healthy": hide_healthy_mode,
                }

            save_history_entry(
                source_name,
                plant_name,
                "YOLO",
                payload["status"],
                payload["title"],
                payload["confidence"],
                elapsed_ms,
                annotated_img,
            )
        else:
            model, device = cls_bundle
            t_start = time.perf_counter()
            leaf_prob = None
            passed = True

            if gk_bundle is not None:
                gk_model, gk_device, gk_classes = gk_bundle
                leaf_prob = check_is_leaf(display_img, gk_model, gk_device, gk_classes)
                if leaf_prob < 0.40:
                    passed = False
                    elapsed_ms = (time.perf_counter() - t_start) * 1000.0
                    payload = {
                        "engine": "MobileNetV2",
                        "image": display_img,
                        "status": "non_leaf",
                        "title": "Không phải ảnh lá cây",
                        "confidence": leaf_prob,
                        "elapsed_ms": elapsed_ms,
                        "advice": "Hệ thống đã dừng chẩn đoán để tránh báo sai. Vui lòng chọn ảnh chụp cận cảnh lá cây.",
                        "details": [],
                        "leaf_prob": leaf_prob,
                        "hide_healthy": hide_healthy_mode,
                    }
                elif leaf_prob < 0.70:
                    passed = False
                    elapsed_ms = (time.perf_counter() - t_start) * 1000.0
                    payload = {
                        "engine": "MobileNetV2",
                        "image": display_img,
                        "status": "suspect",
                        "title": "Ảnh chưa rõ chủ thể lá cây",
                        "confidence": leaf_prob,
                        "elapsed_ms": elapsed_ms,
                        "advice": "Vui lòng chụp cận cảnh 1 chiếc lá rõ nét hơn trên nền sáng đều.",
                        "details": [],
                        "leaf_prob": leaf_prob,
                        "hide_healthy": hide_healthy_mode,
                    }

            if passed:
                results, elapsed_ms = predict_mobilenet(display_img, model, device, classes_info)
                best = results[0]
                conf = best["confidence"]
                if best["healthy"]:
                    status = "healthy"
                    title = best["name"]
                elif conf >= disease_thresh:
                    status = "disease"
                    title = best["name"]
                else:
                    status = "suspect"
                    title = f"Nghi vấn: {best['name']}"

                payload = {
                    "engine": "MobileNetV2",
                    "image": display_img,
                    "status": status,
                    "title": title,
                    "confidence": conf,
                    "elapsed_ms": elapsed_ms,
                    "advice": best["advice"],
                    "details": results,
                    "leaf_prob": leaf_prob,
                    "hide_healthy": hide_healthy_mode,
                }

            save_history_entry(
                source_name,
                plant_name,
                "MobileNetV2",
                payload["status"],
                payload["title"],
                payload["confidence"],
                payload["elapsed_ms"],
                display_img,
            )

    st.session_state["analysis_cache"][key] = payload
    return payload, True


def render_result_card(payload, title=None):
    """Hiển thị Result Card phân cấp 5 tầng sạch sẽ, responsive."""
    if title:
        st.markdown(f"**{title}**")

    col1, col2 = st.columns([1, 1.15], gap="medium")

    with col1:
        with st.container(border=True):
            st.image(payload["image"], use_container_width=True)
            if payload.get("leaf_prob") is not None and payload["status"] != "non_leaf":
                st.caption(f"Xác nhận lá cây: {payload['leaf_prob'] * 100:.1f}%")

    with col2:
        with st.container(border=True):
            status = payload["status"]
            if payload.get("hide_healthy") and status == "healthy":
                st.markdown('<span class="status-pill pill-healthy">KHỎE MẠNH</span>', unsafe_allow_html=True)
                st.caption("Đã ẩn cảnh báo lá khỏe mạnh theo chế độ quét thực tế.")
                return

            pill_map = {
                "disease": ("pill-disease", "PHÁT HIỆN BỆNH"),
                "suspect": ("pill-suspect", "NGHI VẤN BỆNH"),
                "healthy": ("pill-healthy", "KHỎE MẠNH"),
                "non_leaf": ("pill-nonleaf", "KHÔNG PHẢI LÁ"),
            }
            pill_cls, pill_text = pill_map.get(status, ("pill-nonleaf", status.upper()))

            # Dòng 1: Status Pill
            st.markdown(f'<span class="status-pill {pill_cls}">{pill_text}</span>', unsafe_allow_html=True)

            # Dòng 2: Tên chẩn đoán chính + 2 chỉ số gọn
            st.markdown(f'<div class="result-title">{html.escape(payload["title"])}</div>', unsafe_allow_html=True)
            m1, m2 = st.columns(2)
            m1.metric("Độ tin cậy", f"{payload['confidence'] * 100:.1f}%")
            m2.metric("Thời gian xử lý", f"{payload['elapsed_ms']:.1f} ms")

            # Dòng 3: Thanh tiến trình độ tin cậy
            st.progress(min(max(float(payload["confidence"]), 0.0), 1.0))

            # Dòng 4: Khối Khuyến nghị xử lý tách biệt
            st.markdown(
                f"""
                <div class="advice-box">
                    <div class="advice-label">Khuyến nghị xử lý</div>
                    {html.escape(payload["advice"])}
                </div>
                """,
                unsafe_allow_html=True,
            )

            # Dòng 5: Expander xem Top 3 hoặc chi tiết vùng YOLO
            details = payload.get("details", [])
            if details:
                exp_label = (
                    f"Chi tiết {len(details)} vùng khoanh (YOLO)"
                    if payload["engine"] == "YOLO"
                    else "Xem Top 3 khả năng cao nhất"
                )
                with st.expander(exp_label):
                    for i, item in enumerate(details, start=1):
                        if payload["engine"] == "YOLO" and payload.get("hide_healthy") and item.get("healthy"):
                            continue
                        st.write(f"{i}. **{item['name']}** — `{item['confidence'] * 100:.1f}%`")


def render_empty_state(media_type="ảnh"):
    st.markdown(
        f"""
        <div class="empty-state">
            <div class="empty-state-title">Hướng dẫn chụp / quay {media_type} để AI nhận diện chính xác nhất</div>
            <ul>
                <li>Đưa camera lại gần để chiếc lá chiếm phần lớn khung hình, lấy nét rõ các vết đốm hoặc vùng bất thường.</li>
                <li>Chụp ở nơi đủ ánh sáng tự nhiên, tránh ngược sáng mạnh hoặc nền quá tối gây nhầm với vết cháy lá.</li>
                <li>Với ảnh chụp đơn, nên đặt 1 chiếc lá trên nền phẳng sáng màu để đạt độ chính xác cao nhất.</li>
            </ul>
        </div>
        """,
        unsafe_allow_html=True,
    )


def render_mode_evaluation(mode_source_name, engine_name, current_metrics=None):
    st.divider()
    with st.container(border=True):
        st.markdown(f"**Đánh giá hiệu năng — {mode_source_name}** (`{engine_name}`)")
        history_mode = [h for h in load_history() if h.get("source") == mode_source_name]

        if current_metrics is not None:
            ms_val = current_metrics.get("avg_ms", 0.0)
            fps_val = 1000.0 / ms_val if ms_val > 0 else 0.0
            total_sec = current_metrics.get("total_sec", ms_val / 1000.0)
            conf_pct = current_metrics.get("avg_conf", 0.0) * 100.0

            c1, c2, c3, c4 = st.columns(4)
            c1.metric("Tốc độ", f"{fps_val:.1f} FPS")
            c2.metric("Thời gian / ảnh", f"{ms_val:.1f} ms")
            c3.metric("Tổng thời gian", f"{total_sec:.2f} giây")
            c4.metric("Độ tin cậy TB", f"{conf_pct:.1f}%")
        elif history_mode:
            ms_list = [h["inference_ms"] for h in history_mode if h.get("inference_ms", 0) > 0]
            conf_list = [h["confidence"] for h in history_mode if h.get("confidence", 0) > 0]
            avg_ms = sum(ms_list) / len(ms_list) if ms_list else 0.0
            avg_fps = 1000.0 / avg_ms if avg_ms > 0 else 0.0
            avg_conf = sum(conf_list) / len(conf_list) if conf_list else 0.0

            c1, c2, c3, c4 = st.columns(4)
            c1.metric("Tốc độ TB", f"{avg_fps:.1f} FPS")
            c2.metric("Thời gian TB", f"{avg_ms:.1f} ms")
            c3.metric("Tổng lượt quét", f"{len(history_mode)} lượt")
            c4.metric("Độ tin cậy TB", f"{avg_conf:.1f}%")
        else:
            st.caption("Chưa có dữ liệu đo hiệu năng ở chế độ này.")


# ================= QUÉT VIDEO =================
def analyze_video(
    video_bytes,
    file_ext,
    classes_info,
    engine_mode,
    cls_bundle,
    yolo_model,
    gk_bundle,
    suspect_thresh=0.35,
    disease_thresh=0.65,
    sample_interval_sec=1.0,
    max_samples=60,
):
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=file_ext) as tmp:
            tmp.write(video_bytes)
            tmp_path = tmp.name

        cap = cv2.VideoCapture(tmp_path)
        if not cap.isOpened():
            return None, "Không thể mở file video này. Hãy thử định dạng MP4 hoặc MOV chuẩn."

        fps = cap.get(cv2.CAP_PROP_FPS)
        if not fps or math.isnan(fps) or fps <= 0:
            fps = 30.0

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        step = max(1, int(round(fps * sample_interval_sec)))

        progress_bar = st.progress(0.0, text="Đang quét video...")
        t_video_start = time.perf_counter()

        sampled_count = 0
        healthy_hidden_count = 0
        non_leaf_count = 0
        disease_alerts = []
        suspect_alerts = []
        disease_stats = defaultdict(lambda: {"count": 0, "conf_sum": 0.0, "info": None, "status": "disease"})
        times_ms = []

        frame_idx = 0
        while sampled_count < max_samples:
            ret, frame = cap.read()
            if not ret:
                break

            if frame_idx % step == 0:
                sampled_count += 1
                timestamp = frame_idx / fps
                time_str = format_timestamp(timestamp)
                pil_img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))

                if engine_mode == "yolo" and yolo_model is not None:
                    annotated, dets, elapsed_ms = predict_yolo(
                        pil_img,
                        yolo_model,
                        classes_info,
                        suspect_thresh=suspect_thresh,
                        disease_thresh=disease_thresh,
                        hide_healthy=True,
                    )
                    times_ms.append(elapsed_ms)

                    if not dets:
                        non_leaf_count += 1
                    else:
                        d_list = [d for d in dets if d["status"] == "disease"]
                        s_list = [d for d in dets if d["status"] == "suspect"]

                        if d_list:
                            top_d = max(d_list, key=lambda x: x["confidence"])
                            thumb = annotated.copy()
                            thumb.thumbnail((420, 420))
                            disease_alerts.append({"time": time_str, "image": thumb, "item": top_d})
                            st_entry = disease_stats[f"disease::{top_d['id']}"]
                            st_entry["count"] += 1
                            st_entry["conf_sum"] += top_d["confidence"]
                            st_entry["info"] = top_d
                            st_entry["status"] = "disease"
                        elif s_list:
                            top_s = max(s_list, key=lambda x: x["confidence"])
                            thumb = annotated.copy()
                            thumb.thumbnail((420, 420))
                            suspect_alerts.append({"time": time_str, "image": thumb, "item": top_s})
                            st_entry = disease_stats[f"suspect::{top_s['id']}"]
                            st_entry["count"] += 1
                            st_entry["conf_sum"] += top_s["confidence"]
                            st_entry["info"] = top_s
                            st_entry["status"] = "suspect"
                        else:
                            healthy_hidden_count += 1
                else:
                    model, device = cls_bundle
                    is_leaf = True
                    if gk_bundle is not None:
                        gk_model, gk_device, gk_classes = gk_bundle
                        if check_is_leaf(pil_img, gk_model, gk_device, gk_classes) < 0.70:
                            is_leaf = False

                    if not is_leaf:
                        non_leaf_count += 1
                    else:
                        results, elapsed_ms = predict_mobilenet(pil_img, model, device, classes_info)
                        times_ms.append(elapsed_ms)
                        best = results[0]

                        if best["healthy"]:
                            healthy_hidden_count += 1
                        elif best["confidence"] >= disease_thresh:
                            thumb = pil_img.copy()
                            thumb.thumbnail((420, 420))
                            disease_alerts.append({"time": time_str, "image": thumb, "item": best})
                            st_entry = disease_stats[f"disease::{best['id']}"]
                            st_entry["count"] += 1
                            st_entry["conf_sum"] += best["confidence"]
                            st_entry["info"] = best
                            st_entry["status"] = "disease"
                        elif best["confidence"] >= suspect_thresh:
                            thumb = pil_img.copy()
                            thumb.thumbnail((420, 420))
                            suspect_alerts.append({"time": time_str, "image": thumb, "item": best})
                            st_entry = disease_stats[f"suspect::{best['id']}"]
                            st_entry["count"] += 1
                            st_entry["conf_sum"] += best["confidence"]
                            st_entry["info"] = best
                            st_entry["status"] = "suspect"
                        else:
                            non_leaf_count += 1

                if total_frames > 0:
                    est_total = min(max_samples, max(1, math.ceil(total_frames / step)))
                    progress_bar.progress(
                        min(sampled_count / est_total, 1.0),
                        text=f"Đang quét khung hình {sampled_count}/{est_total} (mốc {time_str})...",
                    )

            frame_idx += 1

        cap.release()
        progress_bar.progress(1.0, text=f"Hoàn tất! Đã quét {sampled_count} khung hình.")

        avg_ms = sum(times_ms) / len(times_ms) if times_ms else 0.0
        total_sec = time.perf_counter() - t_video_start
        summary = []
        all_confs = []
        for _, data in disease_stats.items():
            avg_c = data["conf_sum"] / data["count"]
            all_confs.append(avg_c)
            summary.append({
                "status": data["status"],
                "name": data["info"]["name"],
                "advice": data["info"]["advice"],
                "count": data["count"],
                "avg_confidence": avg_c,
            })
        summary.sort(key=lambda x: (x["status"] == "disease", x["count"], x["avg_confidence"]), reverse=True)
        overall_conf = (sum(all_confs) / len(all_confs)) if all_confs else (1.0 if healthy_hidden_count > 0 else 0.0)

        return {
            "sampled_count": sampled_count,
            "healthy_hidden_count": healthy_hidden_count,
            "non_leaf_count": non_leaf_count,
            "disease_alerts": disease_alerts,
            "suspect_alerts": suspect_alerts,
            "summary": summary,
            "avg_ms": avg_ms,
            "total_sec": total_sec,
            "overall_conf": overall_conf,
        }, None
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


# ================= KHỞI TẠO DỮ LIỆU & SIDEBAR =================
plants = get_available_plants()
if not plants:
    st.error("Chưa tìm thấy dữ liệu mô hình cây trồng hợp lệ trong hệ thống.")
    st.stop()

has_gatekeeper = os.path.exists(GATEKEEPER_MODEL_PATH) and os.path.exists(GATEKEEPER_CLASSES_PATH)

with st.sidebar:
    st.markdown("### Cấu hình chẩn đoán")
    plant_keys = list(plants.keys())
    selected_key = st.selectbox(
        "Chọn loại cây trồng",
        options=plant_keys,
        format_func=lambda k: plants[k].get("plant_name", k),
    )

    plant_info = plants[selected_key]
    classes_info = plant_info.get("classes", [])
    plant_display_name = plant_info.get("plant_name", selected_key)

    if not classes_info:
        st.error("Cấu hình danh sách bệnh cho loại cây này đang trống.")
        st.stop()

    available_engines = []
    if plant_info["_has_yolo"] and HAS_ULTRALYTICS:
        available_engines.append("yolo")
    if plant_info["_has_cls"]:
        available_engines.append("mobilenet")

    if not available_engines:
        st.error("Không tìm thấy mô hình khả dụng cho loại cây đã chọn.")
        st.stop()

    engine_mode = st.radio(
        "Chế độ mô hình",
        options=available_engines,
        format_func=lambda m: "YOLO Khoanh vùng" if m == "yolo" else "MobileNetV2 Phân loại",
    )

    with st.expander("Ngưỡng cảnh báo & Bộ lọc"):
        disease_thresh_pct = st.slider("Ngưỡng xác nhận bệnh (%)", 50, 95, 65, 5)
        suspect_thresh_pct = st.slider("Ngưỡng nghi vấn bệnh (%)", 15, 60, 35, 5)

        if suspect_thresh_pct >= disease_thresh_pct:
            adjusted_pct = max(15, disease_thresh_pct - 15)
            st.warning(
                f"Ngưỡng nghi vấn ({suspect_thresh_pct}%) phải nhỏ hơn ngưỡng bệnh ({disease_thresh_pct}%). "
                f"Hệ thống tự động điều chỉnh ngưỡng nghi vấn về **{adjusted_pct}%**."
            )
            suspect_thresh_pct = adjusted_pct

        disease_thresh = disease_thresh_pct / 100.0
        suspect_thresh = suspect_thresh_pct / 100.0

        enable_gatekeeper = False
        if engine_mode == "mobilenet":
            enable_gatekeeper = st.checkbox(
                "Bật bộ lọc nhận diện lá cây",
                value=has_gatekeeper,
                disabled=not has_gatekeeper,
            )

    with st.expander(f"Danh sách bệnh hỗ trợ ({len(classes_info)})"):
        for idx, c in enumerate(classes_info, start=1):
            st.write(f"{idx}. {c['name']}")

    st.divider()
    dev_mode = st.toggle("Chế độ nhà phát triển (Đánh giá mô hình)", value=False)
    if dev_mode and not plant_info["_has_yolo"]:
        st.caption("Ghi chú kỹ thuật: Chưa có `yolo_best.pt` cho cây này (dùng `train_yolo_colab.py` để tạo).")

# Nạp mô hình với spinner phản hồi
cls_bundle = None
yolo_model = None
with st.spinner("Đang nạp mô hình AI..."):
    if engine_mode == "yolo":
        yolo_model = load_yolo_model(plant_info["_yolo_path"])
    else:
        cls_bundle = load_mobilenet_model(plant_info["_cls_path"], len(classes_info))

    gk_bundle = None
    if engine_mode == "mobilenet" and enable_gatekeeper and has_gatekeeper:
        gk_classes = load_gatekeeper_classes(GATEKEEPER_CLASSES_PATH)
        gk_model, gk_device = load_mobilenet_model(GATEKEEPER_MODEL_PATH, len(gk_classes))
        gk_bundle = (gk_model, gk_device, gk_classes)

# ================= HEADER GỌN GÀNG KÈM BADGE TRẠNG THÁI =================
engine_label = "YOLO Khoanh vùng" if engine_mode == "yolo" else "MobileNetV2"
st.markdown(
    f"""
    <div class="app-header">
        <div>
            <div class="app-header-title">🌿 Chẩn đoán bệnh cây trồng AI</div>
            <div class="app-header-sub">Nhận diện sâu bệnh qua ảnh, video vườn cây và camera trực tiếp</div>
        </div>
        <div class="header-badges">
            <span class="header-badge header-badge-accent">Cây: {html.escape(plant_display_name)}</span>
            <span class="header-badge">Engine: {engine_label}</span>
            <span class="header-badge">Hỗ trợ: {len(classes_info)} trạng thái</span>
        </div>
    </div>
    """,
    unsafe_allow_html=True,
)

# ================= ĐIỀU HƯỚNG TAB (4 TAB MẶC ĐỊNH + TAB DEV KHI BẬT TOGGLE) =================
tab_labels = ["Chẩn đoán ảnh", "Quét Video", "Camera trực tiếp", "Lịch sử"]
if dev_mode:
    tab_labels.append("Đánh giá hiệu năng")

tabs = st.tabs(tab_labels)
tab_img, tab_video, tab_cam, tab_history = tabs[0], tabs[1], tabs[2], tabs[3]
tab_eval = tabs[4] if dev_mode else None

# --- TAB 1: CHẨN ĐOÁN ẢNH ---
with tab_img:
    uploaded_files = st.file_uploader(
        "Tải lên 1 hoặc nhiều ảnh lá cây (JPG, PNG, WEBP)",
        type=["jpg", "jpeg", "png", "bmp", "webp"],
        accept_multiple_files=True,
    )

    img_eval_metrics = None
    if not uploaded_files:
        render_empty_state("ảnh")
    else:
        t_batch = time.perf_counter()
        payloads = []
        for idx, file in enumerate(uploaded_files):
            if idx > 0:
                st.divider()
            raw_bytes = file.getvalue()
            img = ImageOps.exif_transpose(Image.open(file)).convert("RGB")
            payload, is_new = run_or_get_cached_analysis(
                raw_bytes=raw_bytes,
                display_img=img,
                source_name="Gửi ảnh",
                plant_key=selected_key,
                plant_name=plant_display_name,
                classes_info=classes_info,
                engine_mode=engine_mode,
                cls_bundle=cls_bundle,
                yolo_model=yolo_model,
                gk_bundle=gk_bundle,
                suspect_thresh=suspect_thresh,
                disease_thresh=disease_thresh,
                hide_healthy_mode=False,
            )
            if is_new:
                if payload["status"] == "disease":
                    st.toast(f"Phát hiện bệnh: {payload['title']}")
                elif payload["status"] == "suspect":
                    st.toast(f"Nghi vấn: {payload['title']}")

            title = f"Ảnh {idx + 1}: {file.name}" if len(uploaded_files) > 1 else None
            render_result_card(payload, title=title)
            payloads.append(payload)

        if payloads:
            img_eval_metrics = {
                "avg_ms": sum(p["elapsed_ms"] for p in payloads) / len(payloads),
                "total_sec": time.perf_counter() - t_batch,
                "avg_conf": sum(p["confidence"] for p in payloads) / len(payloads),
            }

    render_mode_evaluation("Gửi ảnh", engine_label, current_metrics=img_eval_metrics)

# --- TAB 2: QUÉT VIDEO ---
with tab_video:
    if not HAS_CV2:
        st.warning("Tính năng quét video hiện chưa khả dụng do thiếu thư viện xử lý video trên hệ thống.")
        if dev_mode:
            st.caption("Lệnh cài đặt: `py -3.11 -m pip install opencv-python-headless`")
    else:
        with st.container(border=True):
            c1, c2, c3 = st.columns([1, 1, 1.5], gap="medium", vertical_alignment="bottom")
            with c1:
                sample_interval = st.slider("Chu kỳ quét (giây/khung)", 0.5, 3.0, 1.0, 0.5)
            with c2:
                max_samples = st.slider("Số khung quét tối đa", 10, 120, 40, 10)
            with c3:
                video_file = st.file_uploader(
                    "Chọn video quay lá cây (MP4, MOV, AVI, MKV, WEBM)",
                    type=["mp4", "mov", "avi", "mkv", "webm"],
                )

        video_eval_metrics = None
        if video_file is None:
            render_empty_state("video")
        else:
            video_bytes = video_file.getvalue()
            v_left, v_right = st.columns([1, 1], gap="medium")

            with v_left:
                with st.container(border=True):
                    st.markdown("**Video đầu vào**")
                    st.video(video_bytes)
                    start_scan = st.button("Bắt đầu quét video", type="primary", use_container_width=True)

            with v_right:
                with st.container(border=True):
                    st.markdown("**Thông báo phát hiện bệnh**")
                    if not start_scan:
                        st.caption("Nhấn 'Bắt đầu quét video' ở bên trái. Lá khỏe mạnh sẽ tự động ẩn, chỉ hiển thị cảnh báo Bệnh và Nghi vấn.")
                    else:
                        file_ext = os.path.splitext(video_file.name)[1] or ".mp4"
                        report, err = analyze_video(
                            video_bytes=video_bytes,
                            file_ext=file_ext,
                            classes_info=classes_info,
                            engine_mode=engine_mode,
                            cls_bundle=cls_bundle,
                            yolo_model=yolo_model,
                            gk_bundle=gk_bundle,
                            suspect_thresh=suspect_thresh,
                            disease_thresh=disease_thresh,
                            sample_interval_sec=sample_interval,
                            max_samples=max_samples,
                        )

                        if err:
                            st.error(err)
                        else:
                            video_eval_metrics = {
                                "avg_ms": report["avg_ms"],
                                "total_sec": report["total_sec"],
                                "avg_conf": report["overall_conf"],
                            }

                            m1, m2, m3 = st.columns(3)
                            m1.metric("Khung đã quét", report["sampled_count"])
                            m2.metric("Phát hiện bệnh", len(report["disease_alerts"]))
                            m3.metric("Nghi vấn", len(report["suspect_alerts"]))

                            if report["disease_alerts"]:
                                top_d = report["summary"][0]
                                st.toast(f"Cảnh báo bệnh trong video: {top_d['name']}")
                                st.markdown('<span class="status-pill pill-disease">CẢNH BÁO BỆNH</span>', unsafe_allow_html=True)
                                st.markdown(f'<div class="result-title">{html.escape(top_d["name"])}</div>', unsafe_allow_html=True)
                                st.caption(f"Xuất hiện ở {len(report['disease_alerts'])} khung hình — Độ tin cậy TB {top_d['avg_confidence'] * 100:.1f}%")
                                st.markdown(
                                    f'<div class="advice-box"><div class="advice-label">Khuyến nghị xử lý</div>{html.escape(top_d["advice"])}</div>',
                                    unsafe_allow_html=True,
                                )
                                save_history_entry(
                                    "Quét Video",
                                    plant_display_name,
                                    engine_mode.upper(),
                                    "disease",
                                    top_d["name"],
                                    top_d["avg_confidence"],
                                    report["avg_ms"],
                                    report["disease_alerts"][0]["image"],
                                    note=f"{len(report['disease_alerts'])} khung bệnh, {len(report['suspect_alerts'])} khung nghi vấn",
                                )
                            elif report["suspect_alerts"]:
                                top_s = report["summary"][0]
                                st.toast(f"Nghi vấn bệnh trong video: {top_s['name']}")
                                st.markdown('<span class="status-pill pill-suspect">NGHI VẤN BỆNH</span>', unsafe_allow_html=True)
                                st.markdown(f'<div class="result-title">{html.escape(top_s["name"])}</div>', unsafe_allow_html=True)
                                st.caption(f"Phát hiện lá bất thường ở {len(report['suspect_alerts'])} khung hình. Hãy kiểm tra lại gần hơn.")
                                save_history_entry(
                                    "Quét Video",
                                    plant_display_name,
                                    engine_mode.upper(),
                                    "suspect",
                                    f"Nghi vấn: {top_s['name']}",
                                    top_s["avg_confidence"],
                                    report["avg_ms"],
                                    report["suspect_alerts"][0]["image"],
                                )
                            elif report["healthy_hidden_count"] > 0:
                                st.markdown('<span class="status-pill pill-healthy">KHÔNG PHÁT HIỆN BỆNH</span>', unsafe_allow_html=True)
                                st.caption(f"Đã tự động ẩn {report['healthy_hidden_count']} khung hình lá khỏe mạnh.")
                                save_history_entry(
                                    "Quét Video",
                                    plant_display_name,
                                    engine_mode.upper(),
                                    "healthy",
                                    "Toàn bộ lá khỏe mạnh",
                                    1.0,
                                    report["avg_ms"],
                                )
                            else:
                                st.markdown('<span class="status-pill pill-nonleaf">KHÔNG THẤY LÁ RÕ NÉT</span>', unsafe_allow_html=True)
                                st.caption("Hãy quay chậm và đưa camera lại gần lá hơn.")

                            alerts_to_show = (
                                [("BỆNH", a) for a in report["disease_alerts"]]
                                + [("NGHI VẤN", a) for a in report["suspect_alerts"]]
                            )
                            if alerts_to_show:
                                with st.expander(f"Xem {len(alerts_to_show)} khung hình Bệnh / Nghi vấn", expanded=True):
                                    cols = st.columns(2)
                                    for i, (tag, alert) in enumerate(alerts_to_show[:6]):
                                        with cols[i % 2]:
                                            st.image(alert["image"], use_container_width=True)
                                            st.caption(
                                                f"{alert['time']} | {tag}: {alert['item']['name']} "
                                                f"({alert['item']['confidence'] * 100:.1f}%)"
                                            )

        render_mode_evaluation("Quét Video", engine_label, current_metrics=video_eval_metrics)

# --- TAB 3: CAMERA TRỰC TIẾP ---
with tab_cam:
    hide_healthy_cam = st.checkbox("Ẩn thông báo lá khỏe mạnh khi quét trực tiếp", value=True)
    cam_file = st.camera_input("Đưa lá cây vào khung hình rồi bấm chụp")

    cam_eval_metrics = None
    if cam_file is None:
        render_empty_state("ảnh từ camera")
    else:
        t_cam = time.perf_counter()
        cam_bytes = cam_file.getvalue()
        cam_img = ImageOps.exif_transpose(Image.open(cam_file)).convert("RGB")
        payload, is_new = run_or_get_cached_analysis(
            raw_bytes=cam_bytes,
            display_img=cam_img,
            source_name="Camera",
            plant_key=selected_key,
            plant_name=plant_display_name,
            classes_info=classes_info,
            engine_mode=engine_mode,
            cls_bundle=cls_bundle,
            yolo_model=yolo_model,
            gk_bundle=gk_bundle,
            suspect_thresh=suspect_thresh,
            disease_thresh=disease_thresh,
            hide_healthy_mode=hide_healthy_cam,
        )
        if is_new:
            if payload["status"] == "disease":
                st.toast(f"Phát hiện bệnh: {payload['title']}")
            elif payload["status"] == "suspect":
                st.toast(f"Nghi vấn: {payload['title']}")

        render_result_card(payload)
        cam_eval_metrics = {
            "avg_ms": payload["elapsed_ms"],
            "total_sec": time.perf_counter() - t_cam,
            "avg_conf": payload["confidence"],
        }

    render_mode_evaluation("Camera", engine_label, current_metrics=cam_eval_metrics)

# --- TAB 4: LỊCH SỬ ---
with tab_history:
    history = load_history()

    col_f1, col_f2 = st.columns([2.5, 1], vertical_alignment="bottom")
    with col_f1:
        filter_status = st.selectbox(
            "Lọc theo trạng thái",
            ["Tất cả", "disease", "suspect", "healthy", "non_leaf"],
            format_func=lambda s: {
                "Tất cả": "Tất cả trạng thái",
                "disease": "Bị bệnh",
                "suspect": "Nghi vấn bệnh",
                "healthy": "Khỏe mạnh",
                "non_leaf": "Không phải lá",
            }[s],
        )
    with col_f2:
        if st.button("Xóa lịch sử", disabled=(len(history) == 0), use_container_width=True):
            confirm_clear_history_dialog()

    filtered = history if filter_status == "Tất cả" else [h for h in history if h["status"] == filter_status]

    if not filtered:
        st.info("Chưa có bản ghi lịch sử chẩn đoán nào phù hợp.")
    else:
        pill_map = {
            "disease": ("pill-disease", "BỊ BỆNH"),
            "suspect": ("pill-suspect", "NGHI VẤN"),
            "healthy": ("pill-healthy", "KHỎE MẠNH"),
            "non_leaf": ("pill-nonleaf", "KHÔNG PHẢI LÁ"),
        }
        for item in filtered[:50]:
            with st.container(border=True):
                hc1, hc2 = st.columns([0.8, 3.2], vertical_alignment="center")
                with hc1:
                    if item.get("thumb_path") and os.path.exists(item["thumb_path"]):
                        st.image(item["thumb_path"], use_container_width=True)
                with hc2:
                    p_cls, p_txt = pill_map.get(item["status"], ("pill-nonleaf", item["status"]))
                    st.markdown(f'<span class="status-pill {p_cls}">{p_txt}</span>', unsafe_allow_html=True)
                    st.markdown(f"**{item['label']}**")
                    st.caption(
                        f"{item['timestamp']} | Nguồn: {item['source']} | Cây: {item['plant']} | "
                        f"{item['engine']} | Tin cậy: {item['confidence']}% | {item['inference_ms']} ms"
                    )
                    if item.get("note"):
                        st.caption(f"Ghi chú: {item['note']}")

# --- TAB 5: ĐÁNH GIÁ HIỆU NĂNG (CHỈ HIỆN KHI BẬT CHẾ ĐỘ NHÀ PHÁT TRIỂN) ---
if tab_eval is not None:
    with tab_eval:
        history_all = load_history()
        with st.container(border=True):
            st.markdown("**1. Thống kê tốc độ thực tế từ lịch sử**")
            if history_all:
                ms_list = [h["inference_ms"] for h in history_all if h.get("inference_ms", 0) > 0]
                avg_ms = sum(ms_list) / len(ms_list) if ms_list else 0.0
                avg_fps = 1000.0 / avg_ms if avg_ms > 0 else 0.0
                e1, e2, e3, e4 = st.columns(4)
                e1.metric("Tổng lượt quét", len(history_all))
                e2.metric("Thời gian TB", f"{avg_ms:.1f} ms")
                e3.metric("Tốc độ tương đương", f"{avg_fps:.1f} FPS")
                e4.metric("Nhanh nhất", f"{min(ms_list):.1f} ms" if ms_list else "-")
            else:
                st.caption("Chưa có dữ liệu lịch sử.")

        with st.container(border=True):
            st.markdown("**2. Benchmark tốc độ suy luận (10 lần liên tiếp)**")
            if st.button("Chạy đo tốc độ ngay", type="primary"):
                with st.spinner("Đang chạy benchmark 10 lần suy luận..."):
                    dummy = Image.fromarray(np.random.randint(0, 255, (480, 640, 3), dtype=np.uint8))
                    bench_times = []
                    if engine_mode == "yolo" and yolo_model is not None:
                        predict_yolo(dummy, yolo_model, classes_info)
                        for _ in range(10):
                            _, _, ms = predict_yolo(dummy, yolo_model, classes_info)
                            bench_times.append(ms)
                    else:
                        model, device = cls_bundle
                        predict_mobilenet(dummy, model, device, classes_info)
                        for _ in range(10):
                            _, ms = predict_mobilenet(dummy, model, device, classes_info)
                            bench_times.append(ms)

                mean_ms = sum(bench_times) / len(bench_times)
                b1, b2, b3 = st.columns(3)
                b1.metric("Trung bình", f"{mean_ms:.1f} ms")
                b2.metric("Tốc độ FPS", f"{1000.0 / max(mean_ms, 0.1):.1f} FPS")
                b3.metric("Min – Max", f"{min(bench_times):.1f} – {max(bench_times):.1f} ms")

        with st.container(border=True):
            st.markdown("**3. Đánh giá độ chính xác trên tập kiểm thử (val)**")
            default_val_dir = f"dataset_{selected_key}/val"
            c_val1, c_val2 = st.columns([2, 1], vertical_alignment="bottom")
            with c_val1:
                val_dir_input = st.text_input("Đường dẫn thư mục val", value=default_val_dir)
            with c_val2:
                max_eval_imgs = st.slider("Số ảnh mẫu", 20, 300, 100, 20)

            if st.button("Chạy đánh giá độ chính xác"):
                if not os.path.exists(val_dir_input):
                    st.error(f"Không tìm thấy thư mục `{val_dir_input}`.")
                elif engine_mode == "yolo":
                    st.info("Với mô hình YOLO, chỉ số chuẩn là mAP50 / mAP50-95 được tính qua `model.val()` khi huấn luyện.")
                else:
                    model, device = cls_bundle
                    exts = (".jpg", ".jpeg", ".png", ".bmp", ".webp")
                    samples = []
                    for cls_item in classes_info:
                        cls_folder = os.path.join(val_dir_input, cls_item["id"])
                        if os.path.isdir(cls_folder):
                            for fname in os.listdir(cls_folder):
                                if fname.lower().endswith(exts):
                                    samples.append((os.path.join(cls_folder, fname), cls_item["id"]))

                    if not samples:
                        st.error("Không tìm thấy ảnh hợp lệ khớp tên lớp trong thư mục val.")
                    else:
                        random.seed(42)
                        chosen = random.sample(samples, min(max_eval_imgs, len(samples)))
                        prog = st.progress(0.0, text="Đang chấm điểm trên tập val...")

                        correct = 0
                        per_class_tp = defaultdict(int)
                        per_class_fp = defaultdict(int)
                        per_class_fn = defaultdict(int)
                        per_class_total = defaultdict(int)
                        eval_times = []

                        for i, (img_path, true_id) in enumerate(chosen, start=1):
                            img = Image.open(img_path).convert("RGB")
                            res, ms = predict_mobilenet(img, model, device, classes_info)
                            eval_times.append(ms)
                            pred_id = res[0]["id"]

                            per_class_total[true_id] += 1
                            if pred_id == true_id:
                                correct += 1
                                per_class_tp[true_id] += 1
                            else:
                                per_class_fn[true_id] += 1
                                per_class_fp[pred_id] += 1

                            prog.progress(i / len(chosen), text=f"Đã chấm {i}/{len(chosen)} ảnh...")

                        acc = correct / len(chosen)
                        precisions, recalls, f1s, rows = [], [], [], []
                        for cls_item in classes_info:
                            cid = cls_item["id"]
                            tp, fp, fn = per_class_tp[cid], per_class_fp[cid], per_class_fn[cid]
                            if per_class_total[cid] == 0:
                                continue
                            p = tp / (tp + fp) if (tp + fp) > 0 else 0.0
                            r = tp / (tp + fn) if (tp + fn) > 0 else 0.0
                            f1 = (2 * p * r / (p + r)) if (p + r) > 0 else 0.0
                            precisions.append(p)
                            recalls.append(r)
                            f1s.append(f1)
                            rows.append({
                                "Tên bệnh": cls_item["name"],
                                "Số ảnh test": per_class_total[cid],
                                "Đúng": tp,
                                "Precision (%)": round(p * 100, 1),
                                "Recall (%)": round(r * 100, 1),
                                "F1-Score (%)": round(f1 * 100, 1),
                            })

                        macro_p = sum(precisions) / len(precisions) if precisions else 0.0
                        macro_r = sum(recalls) / len(recalls) if recalls else 0.0
                        macro_f1 = sum(f1s) / len(f1s) if f1s else 0.0
                        avg_eval_ms = sum(eval_times) / len(eval_times)

                        c1, c2, c3, c4 = st.columns(4)
                        c1.metric("Accuracy", f"{acc * 100:.2f}%")
                        c2.metric("Macro Precision", f"{macro_p * 100:.2f}%")
                        c3.metric("Macro Recall", f"{macro_r * 100:.2f}%")
                        c4.metric("Macro F1-Score", f"{macro_f1 * 100:.2f}%")
                        st.caption(f"Tốc độ trung bình: {avg_eval_ms:.1f} ms/ảnh (~{1000.0 / max(avg_eval_ms, 0.1):.1f} FPS)")
                        st.dataframe(rows, use_container_width=True)
