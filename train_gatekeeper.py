import json
import os
import torch
import torch.nn as nn
from torchvision import datasets, models, transforms
from torch.utils.data import DataLoader
from tqdm import tqdm


def main():
    TRAIN_DIR = "dataset_gatekeeper/train"
    VAL_DIR = "dataset_gatekeeper/val"

    if not os.path.exists(TRAIN_DIR) or not os.path.exists(VAL_DIR):
        print("Chưa có 'dataset_gatekeeper'. Hãy chạy 'py -3.11 prepare_gatekeeper.py' trước!")
        return

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Đang chạy trên thiết bị: {device}")

    BATCH_SIZE = 32
    EPOCHS = 5
    LEARNING_RATE = 0.0002

    train_transforms = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(15),
        transforms.ColorJitter(brightness=0.2, contrast=0.2),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])

    val_transforms = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])

    train_dataset = datasets.ImageFolder(TRAIN_DIR, transform=train_transforms)
    val_dataset = datasets.ImageFolder(VAL_DIR, transform=val_transforms)

    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=2)
    val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False, num_workers=2)

    class_names = train_dataset.classes
    print("Danh sách lớp gác cổng:", class_names)

    model = models.mobilenet_v2(weights=models.MobileNet_V2_Weights.DEFAULT)
    model.classifier[1] = nn.Sequential(
        nn.Dropout(p=0.2),
        nn.Linear(model.last_channel, len(class_names))
    )
    model = model.to(device)

    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)

    best_acc = 0.0
    for epoch in range(EPOCHS):
        print(f"\n--- Epoch {epoch + 1}/{EPOCHS} ---")
        model.train()
        correct_train, total_train = 0, 0
        for images, labels in tqdm(train_loader, desc="Training"):
            images, labels = images.to(device), labels.to(device)
            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()
            _, preds = torch.max(outputs, 1)
            correct_train += torch.sum(preds == labels)
            total_train += labels.size(0)

        print(f"Train Acc: {(correct_train.double() / total_train).item() * 100:.2f}%")

        model.eval()
        correct_val, total_val = 0, 0
        with torch.no_grad():
            for images, labels in tqdm(val_loader, desc="Validating"):
                images, labels = images.to(device), labels.to(device)
                outputs = model(images)
                _, preds = torch.max(outputs, 1)
                correct_val += torch.sum(preds == labels)
                total_val += labels.size(0)

        val_acc = (correct_val.double() / total_val).item()
        print(f"Val Acc: {val_acc * 100:.2f}%")

        if val_acc >= best_acc:
            best_acc = val_acc
            torch.save(model.state_dict(), "gatekeeper_model.pth")
            with open("gatekeeper_classes.json", "w", encoding="utf-8") as f:
                json.dump(class_names, f)
            print(f"⭐ Đã lưu gatekeeper_model.pth ({best_acc * 100:.2f}%)")

    print("\nHoàn tất! Đã tạo xong bộ lọc siêu tốc 'gatekeeper_model.pth'.")


if __name__ == "__main__":
    main()