import os
import sys
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image, ImageOps

# 1. Lấy danh sách tên bệnh theo đúng thứ tự lúc train (ImageFolder sắp xếp theo ASCII)
TRAIN_DIR = "dataset_tomato/train"
DEFAULT_CLASSES = [
    "Tomato___Bacterial_spot",
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Tomato___Leaf_Mold",
    "Tomato___Septoria_leaf_spot",
    "Tomato___Spider_mites Two-spotted_spider_mite",
    "Tomato___Target_Spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    "Tomato___Tomato_mosaic_virus",
    "Tomato___healthy",
]

if os.path.exists(TRAIN_DIR):
    CLASS_NAMES = sorted(d.name for d in os.scandir(TRAIN_DIR) if d.is_dir())
else:
    CLASS_NAMES = DEFAULT_CLASSES

# 2. Bảng dịch sang Tiếng Việt & Gợi ý xử lý cho đủ 10 lớp
VIETNAMESE_INFO = {
    "Tomato___healthy": (
        "Lá cà chua KHỎE MẠNH",
        "Cây đang phát triển tốt, tiếp tục duy trì chế độ tưới nước và bón phân cân đối."
    ),
    "Tomato___Bacterial_spot": (
        "Bệnh ĐỐM VI KHUẨN (Bacterial Spot)",
        "Cắt bỏ lá bệnh đem tiêu hủy, tránh tưới nước lên lá vào chiều tối, có thể dùng thuốc gốc đồng."
    ),
    "Tomato___Early_blight": (
        "Bệnh ĐỐM LÁ SỚM (Early Blight)",
        "Tỉa bớt lá già sát gốc để thông thoáng, phun thuốc phòng trừ nấm (như Mancozeb hoặc gốc đồng)."
    ),
    "Tomato___Late_blight": (
        "Bệnh MỐC SƯƠNG / ĐỐM LÁ MUỘN (Late Blight)",
        "Bệnh lây lan rất nhanh khi ẩm ướt. Cần cách ly/loại bỏ lá nhiễm nặng và xử lý thuốc đặc trị nấm sương."
    ),
    "Tomato___Leaf_Mold": (
        "Bệnh MỐC LÁ (Leaf Mold)",
        "Giảm độ ẩm trong vườn/nhà màng, tăng thông gió và loại bỏ các lá bị mốc ở mặt dưới."
    ),
    "Tomato___Septoria_leaf_spot": (
        "Bệnh ĐỐM LÁ SEPTORIA",
        "Ngắt bỏ lá bệnh, hạn chế làm bắn đất lên lá khi tưới, giữ vườn sạch cỏ dại."
    ),
    "Tomato___Spider_mites Two-spotted_spider_mite": (
        "Cây bị NHỆN ĐỎ HAI CHẤM gây hại",
        "Kiểm tra mặt dưới lá; tăng độ ẩm nhẹ hoặc dùng thuốc/dầu khoáng sinh học đặc trị nhện đỏ."
    ),
    "Tomato___Target_Spot": (
        "Bệnh ĐỐM VÒNG / ĐỐM MẮT CUA (Target Spot)",
        "Tỉa cành thông thoáng, thu gom tàn dư cây bệnh và luân phiên sử dụng thuốc trừ nấm phù hợp."
    ),
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": (
        "Bệnh XOĂN VÀNG LÁ DO VIRUS",
        "Virus chưa có thuốc chữa đặc hiệu; cần nhổ bỏ cây bệnh nặng để tránh lây và kiểm soát bọ phấn trắng truyền bệnh."
    ),
    "Tomato___Tomato_mosaic_virus": (
        "Bệnh KHẢM LÁ DO VIRUS (Mosaic Virus)",
        "Loại bỏ cây bị nhiễm, rửa tay và khử trùng dụng cụ cắt tỉa để tránh lây cơ học sang cây khác."
    ),
}

def load_model(model_path, num_classes, device):
    model = models.mobilenet_v2(weights=None)
    model.classifier[1] = nn.Sequential(
        nn.Dropout(p=0.2),
        nn.Linear(model.last_channel, num_classes)
    )
    model.load_state_dict(torch.load(model_path, map_location=device, weights_only=True))
    model.to(device)
    model.eval()
    return model

DEFAULT_MODEL_PATH = (
    "models_storage/tomato/model.pth"
    if os.path.exists("models_storage/tomato/model.pth")
    else "tomato_model_best.pth"
)

def predict_image(image_path, model_path=DEFAULT_MODEL_PATH, model=None, device=None):
    if not os.path.exists(image_path):
        print(f"Không tìm thấy ảnh tại: {image_path}")
        return

    if device is None:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    if model is None:
        model = load_model(model_path, len(CLASS_NAMES), device)

    # Tiền xử lý giống hệt lúc val
    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])

    image = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
    input_tensor = transform(image).unsqueeze(0).to(device)

    with torch.inference_mode():
        outputs = model(input_tensor)
        probs = torch.softmax(outputs, dim=1)[0]
        confidence, pred_idx = torch.max(probs, dim=0)

    pred_label = CLASS_NAMES[pred_idx.item()]
    conf_percent = confidence.item() * 100
    name_vi, advice = VIETNAMESE_INFO.get(pred_label, (pred_label, "Chưa có hướng dẫn chi tiết."))

    print("\n" + "=" * 45)
    print(f"Ảnh kiểm tra : {image_path}")
    print(f"Nhãn gốc     : {pred_label}")
    print(f"Chẩn đoán    : {name_vi}")
    print(f"Độ tin cậy   : {conf_percent:.2f}%")
    if conf_percent < 70:
        print("Cảnh báo     : Độ tin cậy thấp (ảnh có thể bị mờ hoặc không phải lá cà chua).")
    print(f"Khuyến nghị  : {advice}")
    print("=" * 45 + "\n")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        predict_image(sys.argv[1])
    else:
        print("1. Bấm [Enter] luôn để tự động test thử 5 ảnh ngẫu nhiên trong val")
        print("2. Gõ [c] rồi Enter để mở cửa sổ chọn ảnh trên máy")
        choice = input("Chọn (hoặc dán đường dẫn ảnh vào đây): ").strip().strip('"')

        if choice == "":
            import random
            val_dir = "dataset_tomato/val"
            exts = (".jpg", ".jpeg", ".png", ".bmp", ".webp")
            all_imgs = []
            if os.path.exists(val_dir):
                for cls in os.listdir(val_dir):
                    cls_path = os.path.join(val_dir, cls)
                    if os.path.isdir(cls_path):
                        for f in os.listdir(cls_path):
                            if f.lower().endswith(exts):
                                all_imgs.append(os.path.join(cls_path, f))
            if not all_imgs:
                print("Không tìm thấy ảnh trong thư mục dataset_tomato/val.")
            else:
                device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
                model = load_model(DEFAULT_MODEL_PATH, len(CLASS_NAMES), device)
                for img in random.sample(all_imgs, min(5, len(all_imgs))):
                    predict_image(img, model=model, device=device)
        elif choice.lower() == "c":
            try:
                import tkinter as tk
                from tkinter import filedialog
                root = tk.Tk()
                root.withdraw()
                root.attributes("-topmost", True)
                selected = filedialog.askopenfilename(
                    title="Chọn ảnh lá cà chua",
                    filetypes=[("Image files", "*.jpg *.jpeg *.png *.bmp *.webp")]
                )
                root.destroy()
                if selected:
                    predict_image(selected)
                else:
                    print("Bạn chưa chọn ảnh nào.")
            except Exception as e:
                print("Không mở được cửa sổ chọn ảnh:", e)
        else:
            predict_image(choice)