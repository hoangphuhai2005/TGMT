import json
import os
import torch
import torch.nn as nn
from torchvision import datasets, models, transforms
from torch.utils.data import DataLoader
from tqdm import tqdm


def save_info_json(info_path, plant_display_name, class_names):
    """Tự động tạo hoặc cập nhật info.json đúng thứ tự lớp, giữ nguyên bản dịch cũ nếu có"""
    old_map = {}
    if os.path.exists(info_path):
        with open(info_path, "r", encoding="utf-8-sig") as f:
            old_data = json.load(f)
            for item in old_data.get("classes", []):
                old_map[item["id"]] = item

    classes_list = []
    for cls_id in class_names:
        if cls_id in old_map:
            classes_list.append(old_map[cls_id])
        else:
            is_healthy = "healthy" in cls_id.lower()
            classes_list.append({
                "id": cls_id,
                "name": cls_id.replace("___", " - ").replace("_", " "),
                "healthy": is_healthy,
                "advice": "Cây khỏe mạnh, tiếp tục chăm sóc bình thường." if is_healthy
                          else "Đã phát hiện dấu hiệu bệnh. Hãy kiểm tra kỹ lá và xử lý theo hướng dẫn nông nghiệp."
            })

    data = {
        "plant_name": plant_display_name,
        "classes": classes_list
    }
    with open(info_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def main():
    print("=== HUẤN LUYỆN MÔ HÌNH CÂY TRỒNG ===")
    dataset_dir = input("1. Nhập đường dẫn thư mục dataset (vd: datasets/potato): ").strip().strip('"')
    plant_code = input("2. Nhập mã cây (viết liền không dấu, vd: potato): ").strip()
    plant_display = input("3. Nhập tên hiển thị trên App (vd: Khoai tây (Potato)): ").strip()

    train_dir = os.path.join(dataset_dir, "train")
    val_dir = os.path.join(dataset_dir, "val")
    if not os.path.exists(val_dir):
        val_dir = os.path.join(dataset_dir, "valid")

    if not os.path.exists(train_dir) or not os.path.exists(val_dir):
        print(f"Lỗi: Không tìm thấy thư mục 'train' và 'val'/'valid' bên trong '{dataset_dir}'!")
        return

    output_dir = os.path.join("models_storage", plant_code)
    os.makedirs(output_dir, exist_ok=True)
    model_save_path = os.path.join(output_dir, "model.pth")
    info_save_path = os.path.join(output_dir, "info.json")

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"\nĐang chạy trên thiết bị: {device}")

    BATCH_SIZE = 32
    EPOCHS = 10
    LEARNING_RATE = 0.0001

    train_transforms = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(10),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])

    val_transforms = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])

    train_dataset = datasets.ImageFolder(train_dir, transform=train_transforms)
    val_dataset = datasets.ImageFolder(val_dir, transform=val_transforms)

    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=2)
    val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False, num_workers=2)

    class_names = train_dataset.classes
    num_classes = len(class_names)
    print(f"-> Tìm thấy {num_classes} lớp:")
    for idx, c in enumerate(class_names):
        print(f"   [{idx}] {c}")

    # Tạo sẵn info.json ngay để đồng bộ với App
    save_info_json(info_save_path, plant_display, class_names)

    model = models.mobilenet_v2(weights=models.MobileNet_V2_Weights.DEFAULT)
    model.classifier[1] = nn.Sequential(
        nn.Dropout(p=0.2),
        nn.Linear(model.last_channel, num_classes)
    )
    model = model.to(device)

    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)

    best_acc = 0.0
    for epoch in range(EPOCHS):
        print(f"\n--- Epoch {epoch + 1}/{EPOCHS} ---")
        model.train()
        running_loss, correct_train, total_train = 0.0, 0, 0

        for images, labels in tqdm(train_loader, desc="Training"):
            images, labels = images.to(device), labels.to(device)
            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()

            running_loss += loss.item() * images.size(0)
            _, preds = torch.max(outputs, 1)
            correct_train += torch.sum(preds == labels)
            total_train += labels.size(0)

        print(f"Train Loss: {running_loss / total_train:.4f} - Train Acc: {(correct_train.double() / total_train).item() * 100:.2f}%")

        model.eval()
        val_loss, correct_val, total_val = 0.0, 0, 0
        with torch.no_grad():
            for images, labels in tqdm(val_loader, desc="Validating"):
                images, labels = images.to(device), labels.to(device)
                outputs = model(images)
                loss = criterion(outputs, labels)

                val_loss += loss.item() * images.size(0)
                _, preds = torch.max(outputs, 1)
                correct_val += torch.sum(preds == labels)
                total_val += labels.size(0)

        val_acc = (correct_val.double() / total_val).item()
        print(f"Val Loss: {val_loss / total_val:.4f} - Val Acc: {val_acc * 100:.2f}%")

        if val_acc > best_acc:
            best_acc = val_acc
            torch.save(model.state_dict(), model_save_path)
            print(f"⭐ Đã lưu model tốt nhất vào {model_save_path} ({best_acc * 100:.2f}%)")

    print(f"\nHoàn tất! Bạn có thể mở app.py để dùng ngay loại cây '{plant_display}'.")
    print(f"(Nếu muốn dịch tên bệnh sang Tiếng Việt đẹp hơn, hãy chỉnh lại trong file: {info_save_path})")


if __name__ == "__main__":
    main()