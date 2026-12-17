"""
Backend API (FastAPI) cho LeafGuard AI — chạy trực tiếp các mô hình đã huấn luyện trong C:\\TGMT:
- Bộ lọc lá cây siêu tốc: gatekeeper_model.pth + gatekeeper_classes.json
- Mô hình bệnh theo từng cây: models_storage/<ten_cay>/model.pth (MobileNetV2)
- Tự động nâng cấp sang YOLO khoanh vùng nếu có: models_storage/<ten_cay>/yolo_best.pt

Chạy cục bộ (Linux / WSL / máy không bị chặn torch):
    uvicorn api_server:app --host 0.0.0.0 --port 8000 --reload
"""

import io
import json
import math
import os
import tempfile
import time
from collections import defaultdict
from datetime import datetime, timezone
from typing import Optional

import torch
import torch.nn as nn
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps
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

MODELS_DIR = "models_storage"
GATEKEEPER_MODEL_PATH = "gatekeeper_model.pth"
GATEKEEPER_CLASSES_PATH = "gatekeeper_classes.json"

IMAGE_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

# Bổ sung thông tin chuyên sâu (tên khoa học, mức độ, triệu chứng, nguyên nhân, phòng ngừa)
# cho 10 lớp cà chua để trả về JSON đầy đủ cho giao diện LeafGuard AI
DISEASE_KNOWLEDGE = {
    "Tomato___healthy": {
        "scientificName": "Healthy Foliage",
        "severity": "healthy",
        "severityLabel": "Khỏe mạnh",
        "symptoms": [
            "Màu xanh diệp lục đồng đều trên toàn bộ phiến lá.",
            "Không có đốm nâu/đen, không xoăn rúm hay lớp mốc trắng.",
        ],
        "causes": ["Cây đang được chăm sóc dinh dưỡng và độ ẩm cân đối."],
        "prevention": [
            "Tiếp tục tưới gốc buổi sáng, tránh làm ướt tán lá vào chiều tối.",
            "Kiểm tra định kỳ mặt dưới lá 5–7 ngày/lần.",
        ],
    },
    "Tomato___Late_blight": {
        "scientificName": "Phytophthora infestans",
        "severity": "severe",
        "severityLabel": "Nghiêm trọng",
        "symptoms": [
            "Vết đốm lớn xanh xám sũng nước ở mép lá, nhanh chóng chuyển nâu đen.",
            "Mặt dưới lá có lớp mốc trắng mịn khi độ ẩm cao.",
        ],
        "causes": [
            "Nấm Phytophthora infestans phát triển mạnh khi trời mát ẩm (>85%).",
            "Lây lan cực nhanh qua mưa gió và nước tưới bắn lên lá.",
        ],
        "prevention": [
            "Lên luống cao thoát nước, tỉa lá già sát gốc cho thông thoáng.",
            "Phun phòng thuốc gốc đồng trước các đợt mưa ẩm kéo dài.",
        ],
    },
    "Tomato___Early_blight": {
        "scientificName": "Alternaria solani",
        "severity": "moderate",
        "severityLabel": "Cảnh báo nhẹ",
        "symptoms": [
            "Đốm tròn màu nâu sẫm có vòng đồng tâm đặc trưng, xung quanh có quầng vàng.",
            "Thường khởi phát từ các lá già sát gốc trước.",
        ],
        "causes": ["Nấm Alternaria solani tồn lưu trong đất và tàn dư cây vụ trước."],
        "prevention": [
            "Che phủ màng phủ nông nghiệp hạn chế đất bắn lên lá.",
            "Luân canh cây trồng và bón bổ sung Kali tăng sức đề kháng.",
        ],
    },
    "Tomato___Bacterial_spot": {
        "scientificName": "Xanthomonas perforans",
        "severity": "moderate",
        "severityLabel": "Cảnh báo nhẹ",
        "symptoms": [
            "Nhiều chấm nhỏ màu nâu đen sũng nước rải rác khắp phiến lá.",
            "Vết bệnh cũ khô giòn, dễ rách tạo lỗ thủng nhỏ.",
        ],
        "causes": ["Vi khuẩn xâm nhập qua khí khổng và vết xước khi mưa gió."],
        "prevention": [
            "Tránh tưới phun mưa lên tán lá vào buổi chiều tối.",
            "Khử trùng dụng cụ cắt tỉa và loại bỏ tàn dư cây bệnh.",
        ],
    },
    "Tomato___Leaf_Mold": {
        "scientificName": "Passalora fulva",
        "severity": "moderate",
        "severityLabel": "Cảnh báo nhẹ",
        "symptoms": [
            "Mặt trên lá xuất hiện mảng vàng nhạt không đều.",
            "Mặt dưới lá có lớp mốc mịn màu ô-liu hoặc nâu xám.",
        ],
        "causes": ["Độ ẩm không khí cao kéo dài, vườn/nhà màng bí gió."],
        "prevention": [
            "Tăng thông gió nhà màng, trồng mật độ thưa hợp lý.",
            "Cắt tỉa lá già tầng dưới định kỳ.",
        ],
    },
    "Tomato___Septoria_leaf_spot": {
        "scientificName": "Septoria lycopersici",
        "severity": "moderate",
        "severityLabel": "Cảnh báo nhẹ",
        "symptoms": [
            "Nhiều đốm tròn nhỏ đường kính 2–3mm, tâm màu xám trắng, viền nâu sẫm.",
            "Lá vàng dần và rụng từ dưới gốc lên.",
        ],
        "causes": ["Nấm Septoria lây lan qua giọt nước mưa bắn từ đất lên lá."],
        "prevention": [
            "Giữ vườn sạch cỏ dại, phủ rơm hoặc màng phủ dưới gốc.",
            "Thu gom lá rụng tiêu hủy xa khu vực trồng.",
        ],
    },
    "Tomato___Spider_mites Two-spotted_spider_mite": {
        "scientificName": "Tetranychus urticae",
        "severity": "moderate",
        "severityLabel": "Cảnh báo nhẹ",
        "symptoms": [
            "Mặt trên lá xuất hiện vô số chấm li ti màu vàng nhạt hoặc đồng đỏ.",
            "Mặt dưới lá có nhện rất nhỏ di chuyển và tơ mịn khi nặng.",
        ],
        "causes": ["Nhện đỏ bùng phát mạnh trong thời tiết nắng nóng, khô hanh."],
        "prevention": [
            "Giữ ẩm vườn hợp lý, phun rửa mặt dưới lá bằng tia nước nhẹ vào buổi sáng.",
            "Luân phiên dầu khoáng sinh học hoặc thuốc đặc trị nhện.",
        ],
    },
    "Tomato___Target_Spot": {
        "scientificName": "Corynespora cassiicola",
        "severity": "moderate",
        "severityLabel": "Cảnh báo nhẹ",
        "symptoms": [
            "Đốm tròn nâu có vòng đồng tâm rõ rệt, dễ lan sang cuống và quả.",
            "Lá nhiễm nặng cháy khô và rụng sớm.",
        ],
        "causes": ["Nấm Corynespora phát triển mạnh trong môi trường nóng ẩm."],
        "prevention": [
            "Tỉa cành tạo tán thông thoáng và dọn sạch tàn dư cây bệnh.",
            "Luân phiên hoạt chất trừ nấm phù hợp.",
        ],
    },
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": {
        "scientificName": "Tomato yellow leaf curl virus (TYLCV)",
        "severity": "severe",
        "severityLabel": "Nghiêm trọng",
        "symptoms": [
            "Lá non xoăn rúm cong lên trên, kích thước lá thu nhỏ rõ rệt.",
            "Viền lá chuyển vàng tươi, cây còi cọc và rụng hoa.",
        ],
        "causes": ["Virus TYLCV truyền trực tiếp qua bọ phấn trắng chích hút."],
        "prevention": [
            "Treo bẫy dính vàng kiểm soát bọ phấn trắng và dùng giống kháng virus.",
            "Nhổ bỏ tiêu hủy sớm cây nhiễm nặng để tránh lây cả vườn.",
        ],
    },
    "Tomato___Tomato_mosaic_virus": {
        "scientificName": "Tomato mosaic virus (ToMV)",
        "severity": "severe",
        "severityLabel": "Nghiêm trọng",
        "symptoms": [
            "Lá loang lổ mảng xanh đậm – xanh nhạt dạng khảm, biến dạng nhẹ.",
            "Cây sinh trưởng chậm, trái chín không đều màu.",
        ],
        "causes": ["Virus lây lan cực dễ qua tiếp xúc cơ học (tay, kéo cắt tỉa, hạt giống)."],
        "prevention": [
            "Rửa tay bằng xà phòng và sát trùng kéo trước khi sang cây khác.",
            "Loại bỏ cây bệnh và chọn hạt giống sạch bệnh.",
        ],
    },
}

app = FastAPI(title="LeafGuard AI Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_CACHE = {}


def discover_plants():
    plants = {}
    if not os.path.exists(MODELS_DIR):
        return plants
    for folder in sorted(os.listdir(MODELS_DIR)):
        folder_path = os.path.join(MODELS_DIR, folder)
        if not os.path.isdir(folder_path):
            continue
        info_path = os.path.join(folder_path, "info.json")
        cls_path = os.path.join(folder_path, "model.pth")
        yolo_path = os.path.join(folder_path, "yolo_best.pt")
        if os.path.exists(info_path) and (os.path.exists(cls_path) or os.path.exists(yolo_path)):
            with open(info_path, "r", encoding="utf-8-sig") as f:
                info = json.load(f)
            info["_cls_path"] = cls_path if os.path.exists(cls_path) else None
            info["_yolo_path"] = yolo_path if os.path.exists(yolo_path) else None
            plants[folder] = info
    return plants


def get_mobilenet(model_path: str, num_classes: int):
    cache_key = f"mobilenet::{model_path}::{num_classes}"
    if cache_key not in MODEL_CACHE:
        model = models.mobilenet_v2(weights=None)
        model.classifier[1] = nn.Sequential(
            nn.Dropout(p=0.2),
            nn.Linear(model.last_channel, num_classes),
        )
        model.load_state_dict(torch.load(model_path, map_location=DEVICE, weights_only=True))
        model.to(DEVICE)
        model.eval()
        MODEL_CACHE[cache_key] = model
    return MODEL_CACHE[cache_key]


def get_yolo(yolo_path: str):
    cache_key = f"yolo::{yolo_path}"
    if cache_key not in MODEL_CACHE:
        MODEL_CACHE[cache_key] = YOLO(yolo_path)
    return MODEL_CACHE[cache_key]


def get_gatekeeper():
    if not (os.path.exists(GATEKEEPER_MODEL_PATH) and os.path.exists(GATEKEEPER_CLASSES_PATH)):
        return None, None
    with open(GATEKEEPER_CLASSES_PATH, "r", encoding="utf-8-sig") as f:
        classes = json.load(f)
    model = get_mobilenet(GATEKEEPER_MODEL_PATH, len(classes))
    return model, classes


def check_leaf_probability(image: Image.Image) -> Optional[float]:
    gk_model, gk_classes = get_gatekeeper()
    if gk_model is None or not gk_classes or "la_cay" not in gk_classes:
        return None
    tensor = IMAGE_TRANSFORM(image).unsqueeze(0).to(DEVICE)
    with torch.inference_mode():
        probs = torch.softmax(gk_model(tensor), dim=1)[0]
    return float(probs[gk_classes.index("la_cay")].item())


def enrich_disease_payload(cls_item: dict, plant_name: str, confidence: float, inference_ms: float, alternatives: list):
    cls_id = cls_item["id"]
    is_healthy = cls_item.get("healthy", "healthy" in cls_id.lower())
    kb = DISEASE_KNOWLEDGE.get(cls_id, {})

    default_severity = "healthy" if is_healthy else ("severe" if confidence >= 0.85 else "moderate")
    severity = kb.get("severity", default_severity)
    severity_label = kb.get(
        "severityLabel",
        {"healthy": "Khỏe mạnh", "moderate": "Cảnh báo nhẹ", "severe": "Nghiêm trọng"}.get(severity, "Cảnh báo nhẹ"),
    )
    advice_text = cls_item.get("advice", "Theo dõi tình trạng lá và áp dụng biện pháp chăm sóc phù hợp.")

    return {
        "id": f"scan-{int(time.time() * 1000)}",
        "diseaseId": cls_id,
        "diseaseName": cls_item["name"],
        "scientificName": kb.get("scientificName", cls_id.replace("___", " ")),
        "crop": plant_name,
        "severity": severity,
        "severityLabel": severity_label,
        "confidence": round(confidence * 100, 1),
        "inferenceMs": round(inference_ms),
        "symptoms": kb.get("symptoms", [f"Biểu hiện đặc trưng của {cls_item['name']}."]),
        "causes": kb.get("causes", ["Do tác nhân nấm, vi khuẩn hoặc điều kiện môi trường bất lợi."]),
        "treatment": [advice_text],
        "prevention": kb.get("prevention", ["Giữ vườn thông thoáng, theo dõi định kỳ và chăm sóc cân đối."]),
        "alternatives": alternatives,
        "analyzedAt": datetime.now(timezone.utc).isoformat(),
    }


def predict_single_pil(image: Image.Image, plant_key: str, use_gatekeeper: bool = True):
    plants = discover_plants()
    if not plants:
        raise HTTPException(status_code=500, detail="Chưa có mô hình nào trong models_storage/")

    if plant_key not in plants:
        plant_key = next(iter(plants.keys()))

    plant_info = plants[plant_key]
    classes_info = plant_info["classes"]
    plant_name = plant_info.get("plant_name", plant_key)

    t0 = time.perf_counter()

    # Ưu tiên YOLO khoanh vùng nếu đã có yolo_best.pt
    if plant_info["_yolo_path"] and HAS_ULTRALYTICS:
        yolo = get_yolo(plant_info["_yolo_path"])
        res = yolo.predict(image, conf=0.35, verbose=False)[0]
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        if res.boxes is not None and len(res.boxes) > 0:
            best_box = max(res.boxes, key=lambda b: float(b.conf[0].item()))
            conf = float(best_box.conf[0].item())
            cls_idx = int(best_box.cls[0].item())
            raw_name = res.names[cls_idx] if isinstance(res.names, dict) else res.names[cls_idx]
            matched = next(
                (c for c in classes_info if c["id"].lower() == str(raw_name).lower()),
                {"id": str(raw_name), "name": str(raw_name), "healthy": "healthy" in str(raw_name).lower(), "advice": ""},
            )
            return enrich_disease_payload(matched, plant_name, conf, elapsed_ms, [])

        return {
            "id": f"scan-{int(time.time() * 1000)}",
            "diseaseId": "non-leaf",
            "diseaseName": "Không phát hiện lá cây rõ nét",
            "scientificName": "Out of distribution",
            "crop": plant_name,
            "severity": "moderate",
            "severityLabel": "Cảnh báo nhẹ",
            "confidence": 0.0,
            "inferenceMs": round(elapsed_ms),
            "symptoms": ["Khung hình không chứa chiếc lá rõ nét hoặc bị mờ/quá xa."],
            "causes": ["Ảnh chụp ngoài phạm vi lá cây hoặc ánh sáng yếu."],
            "treatment": ["Đưa camera lại gần 1 chiếc lá rõ nét dưới ánh sáng tự nhiên rồi quét lại."],
            "prevention": ["Đặt lá trên nền sáng đều để đạt độ chính xác cao nhất."],
            "alternatives": [],
            "analyzedAt": datetime.now(timezone.utc).isoformat(),
        }

    # Chế độ MobileNetV2 + Gatekeeper lọc lá
    if use_gatekeeper:
        leaf_prob = check_leaf_probability(image)
        if leaf_prob is not None and leaf_prob < 0.50:
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            return {
                "id": f"scan-{int(time.time() * 1000)}",
                "diseaseId": "non-leaf",
                "diseaseName": "Không phải ảnh lá cây rõ nét",
                "scientificName": "Non-leaf Image",
                "crop": plant_name,
                "severity": "moderate",
                "severityLabel": "Cảnh báo nhẹ",
                "confidence": round(leaf_prob * 100, 1),
                "inferenceMs": round(elapsed_ms),
                "symptoms": [f"Bộ lọc lá cây đánh giá xác suất là lá chỉ đạt {leaf_prob * 100:.1f}%."],
                "causes": ["Ảnh tải lên có thể không phải lá cây hoặc chụp quá xa/bị mờ."],
                "treatment": ["Hãy chụp cận cảnh 1 chiếc lá rõ nét rồi thử phân tích lại."],
                "prevention": ["Tránh nền quá tối hoặc nhiều vật thể lạ che khuất chiếc lá."],
                "alternatives": [],
                "analyzedAt": datetime.now(timezone.utc).isoformat(),
            }

    model = get_mobilenet(plant_info["_cls_path"], len(classes_info))
    tensor = IMAGE_TRANSFORM(image).unsqueeze(0).to(DEVICE)
    with torch.inference_mode():
        outputs = model(tensor)
        probs = torch.softmax(outputs, dim=1)[0]
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    top_k = min(3, len(classes_info))
    top_probs, top_indices = torch.topk(probs, top_k)

    best_idx = top_indices[0].item()
    best_conf = float(top_probs[0].item())
    alternatives = [
        {
            "diseaseId": classes_info[top_indices[i].item()]["id"],
            "diseaseName": classes_info[top_indices[i].item()]["name"],
            "confidence": round(float(top_probs[i].item()) * 100, 1),
        }
        for i in range(1, top_k)
    ]

    return enrich_disease_payload(classes_info[best_idx], plant_name, best_conf, elapsed_ms, alternatives)


def format_mmss(sec: float) -> str:
    m = int(sec // 60)
    s = int(sec % 60)
    return f"{m:02d}:{s:02d}"


@app.get("/api/health")
def health():
    plants = discover_plants()
    return {
        "status": "ok",
        "device": str(DEVICE),
        "gatekeeper": os.path.exists(GATEKEEPER_MODEL_PATH),
        "plants": list(plants.keys()),
    }


@app.get("/api/plants")
def list_plants():
    plants = discover_plants()
    return [
        {
            "id": key,
            "plant_name": info.get("plant_name", key),
            "has_yolo": bool(info["_yolo_path"]),
            "has_cls": bool(info["_cls_path"]),
            "num_classes": len(info.get("classes", [])),
        }
        for key, info in plants.items()
    ]


@app.post("/api/predict-image")
async def api_predict_image(
    file: UploadFile = File(...),
    plant: str = Form("tomato"),
):
    raw = await file.read()
    try:
        img = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"File ảnh không hợp lệ: {e}")

    return predict_single_pil(img, plant_key=plant, use_gatekeeper=True)


@app.post("/api/predict-live")
async def api_predict_live(
    file: UploadFile = File(...),
    plant: str = Form("tomato"),
):
    raw = await file.read()
    try:
        img = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Khung hình không hợp lệ: {e}")

    return predict_single_pil(img, plant_key=plant, use_gatekeeper=True)


@app.post("/api/predict-video")
async def api_predict_video(
    file: UploadFile = File(...),
    fps: float = Form(1.0),
    plant: str = Form("tomato"),
):
    if not HAS_CV2:
        raise HTTPException(status_code=500, detail="Server chưa cài opencv-python-headless.")

    raw = await file.read()
    ext = os.path.splitext(file.filename or "video.mp4")[1] or ".mp4"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
            tmp.write(raw)
            tmp_path = tmp.name

        cap = cv2.VideoCapture(tmp_path)
        if not cap.isOpened():
            raise HTTPException(status_code=400, detail="Không thể đọc file video.")

        vid_fps = cap.get(cv2.CAP_PROP_FPS)
        if not vid_fps or math.isnan(vid_fps) or vid_fps <= 0:
            vid_fps = 30.0

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration_sec = round(total_frames / vid_fps, 1) if total_frames > 0 else 10.0
        safe_fps = max(0.25, min(float(fps), 3.0))
        step = max(1, int(round(vid_fps / safe_fps)))

        timeline = []
        stats = defaultdict(lambda: {"count": 0, "conf_sum": 0.0, "sample": None})
        times_ms = []
        frame_idx = 0
        max_samples = 45

        while len(timeline) < max_samples:
            ret, frame = cap.read()
            if not ret:
                break
            if frame_idx % step == 0:
                sec = round(frame_idx / vid_fps, 1)
                pil_img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
                pred = predict_single_pil(pil_img, plant_key=plant, use_gatekeeper=True)
                times_ms.append(pred["inferenceMs"])

                if pred["diseaseId"] != "non-leaf":
                    timeline.append({
                        "id": f"tl-{frame_idx}",
                        "seconds": sec,
                        "timestamp": format_mmss(sec),
                        "diseaseId": pred["diseaseId"],
                        "diseaseName": pred["diseaseName"],
                        "scientificName": pred["scientificName"],
                        "crop": pred["crop"],
                        "severity": pred["severity"],
                        "severityLabel": pred["severityLabel"],
                        "confidence": pred["confidence"],
                    })
                    st_item = stats[pred["diseaseId"]]
                    st_item["count"] += 1
                    st_item["conf_sum"] += pred["confidence"]
                    st_item["sample"] = pred
            frame_idx += 1

        cap.release()

        if not timeline:
            raise HTTPException(status_code=422, detail="Không phát hiện thấy khung hình lá cây rõ nét nào trong video.")

        summary = []
        for did, entry in stats.items():
            s = entry["sample"]
            summary.append({
                "diseaseId": did,
                "diseaseName": s["diseaseName"],
                "scientificName": s["scientificName"],
                "crop": s["crop"],
                "severity": s["severity"],
                "severityLabel": s["severityLabel"],
                "count": entry["count"],
                "avgConfidence": round(entry["conf_sum"] / entry["count"], 1),
                "symptoms": s["symptoms"],
                "causes": s["causes"],
                "treatment": s["treatment"],
                "prevention": s["prevention"],
            })

        summary.sort(key=lambda x: (x["severity"] != "healthy", x["count"], x["avgConfidence"]), reverse=True)

        return {
            "id": f"vscan-{int(time.time() * 1000)}",
            "fileName": file.filename or "video.mp4",
            "fps": safe_fps,
            "durationSec": duration_sec,
            "totalFrames": len(timeline),
            "inferenceMs": round(sum(times_ms) / len(times_ms)) if times_ms else 0,
            "dominantDisease": summary[0],
            "summary": summary,
            "timeline": timeline,
            "analyzedAt": datetime.now(timezone.utc).isoformat(),
        }
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


# ================= PHỤC VỤ GIAO DIỆN LEAFGUARD AI (frontend/dist) =================
FRONTEND_DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frontend", "dist")

if os.path.isdir(FRONTEND_DIST):
    assets_dir = os.path.join(FRONTEND_DIST, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API không tồn tại")
        candidate = os.path.join(FRONTEND_DIST, full_path)
        if full_path and os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
else:
    @app.get("/", include_in_schema=False)
    def root_info():
        return {
            "message": "LeafGuard AI API đang chạy. Chưa có frontend/dist — hãy chạy 'npm run build' trong thư mục frontend.",
            "health": "/api/health",
        }
