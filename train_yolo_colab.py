"""
Script huấn luyện mô hình khoanh vùng lá cây YOLO26n (chạy tốt nhất trên Google Colab có GPU T4).

HƯỚNG DẪN CHẠY TRÊN GOOGLE COLAB:
1. Lên https://universe.roboflow.com -> tìm bộ dữ liệu 'Tomato Leaf Disease'
   (chọn Export dạng YOLOv8 / YOLO11 / YOLO26, copy đoạn code tải dataset hoặc tải file .zip có data.yaml).
2. Trên Google Colab (chọn Runtime -> Change runtime type -> T4 GPU):
   !pip install -U ultralytics roboflow
3. Giải nén bộ dữ liệu sao cho có file 'data.yaml', sau đó chạy script này!
4. Sau khi train xong, tải file 'runs/detect/tomato_yolo26/weights/best.pt' về máy,
   đổi tên thành 'yolo_best.pt' và bỏ vào:
   C:\\TGMT\\models_storage\\tomato\\yolo_best.pt
   -> Mở lại app.py là chế độ khoanh vùng YOLO26 sẽ tự động kích hoạt!
"""

import os
import shutil
from ultralytics import YOLO


def main():
    # Đường dẫn tới file data.yaml của bộ dữ liệu Roboflow
    DATA_YAML = "dataset_yolo/data.yaml"

    # Chọn bản YOLO26n (nhanh nhất trên CPU/điện thoại) hoặc đổi thành 'yolo26s.pt' để chính xác hơn
    BASE_MODEL = "yolo26n.pt"
    EPOCHS = 50
    IMG_SIZE = 640
    BATCH_SIZE = 16

    if not os.path.exists(DATA_YAML):
        print(f"Không tìm thấy '{DATA_YAML}'.")
        print("Hãy tải bộ dữ liệu có khung nhãn (bounding box) từ Roboflow Universe và đặt đường dẫn đúng vào DATA_YAML.")
        return

    print(f"Bắt đầu huấn luyện {BASE_MODEL} với {DATA_YAML}...")
    model = YOLO(BASE_MODEL)

    model.train(
        data=DATA_YAML,
        epochs=EPOCHS,
        imgsz=IMG_SIZE,
        batch=BATCH_SIZE,
        project="runs/detect",
        name="tomato_yolo26",
        exist_ok=True,
    )

    # Đánh giá độ chính xác (mAP50, mAP50-95, Precision, Recall) trên tập val
    print("\nĐang đánh giá độ chính xác trên tập val...")
    metrics = model.val()
    print(f"-> mAP50    : {metrics.box.map50 * 100:.2f}%")
    print(f"-> mAP50-95 : {metrics.box.map * 100:.2f}%")
    print(f"-> Precision: {metrics.box.mp * 100:.2f}%")
    print(f"-> Recall   : {metrics.box.mr * 100:.2f}%")

    # Sao chép file trọng số tốt nhất ra sẵn để bỏ vào models_storage/tomato/yolo_best.pt
    best_weights = os.path.join("runs", "detect", "tomato_yolo26", "weights", "best.pt")
    if os.path.exists(best_weights):
        os.makedirs("models_storage/tomato", exist_ok=True)
        dst = os.path.join("models_storage", "tomato", "yolo_best.pt")
        shutil.copy2(best_weights, dst)
        print(f"\nHoàn tất! Đã lưu model khoanh vùng tại: {dst}")


if __name__ == "__main__":
    main()
