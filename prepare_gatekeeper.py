import os
import random
import shutil

NON_LEAF_SOURCE = "natural_images"
LEAF_SOURCE = "dataset_tomato/train"
OUTPUT_DIR = "dataset_gatekeeper"
SPLIT_RATIO = 0.8
IMAGE_EXTS = (".jpg", ".jpeg", ".png", ".bmp", ".webp")


def collect_images(root_dir):
    files = []
    if not os.path.exists(root_dir):
        return files
    for root, _, filenames in os.walk(root_dir):
        for f in filenames:
            if f.lower().endswith(IMAGE_EXTS):
                files.append(os.path.join(root, f))
    return files


def copy_split(files, class_name, prefix):
    random.shuffle(files)
    split_idx = int(len(files) * SPLIT_RATIO)
    splits = {
        "train": files[:split_idx],
        "val": files[split_idx:],
    }
    for split_name, split_files in splits.items():
        target_dir = os.path.join(OUTPUT_DIR, split_name, class_name)
        os.makedirs(target_dir, exist_ok=True)
        for i, src in enumerate(split_files):
            ext = os.path.splitext(src)[1].lower()
            dst = os.path.join(target_dir, f"{prefix}_{i:05d}{ext}")
            shutil.copy2(src, dst)


def main():
    non_leaf_imgs = collect_images(NON_LEAF_SOURCE)
    if len(non_leaf_imgs) < 50:
        print(f"Chưa đủ ảnh trong '{NON_LEAF_SOURCE}' (hiện có {len(non_leaf_imgs)} ảnh).")
        print("Hãy bỏ ít nhất 200-1000 ảnh không phải lá (người, chó mèo, xe cộ, nhà cửa...) vào đó trước!")
        return

    leaf_imgs = collect_images(LEAF_SOURCE)
    if not leaf_imgs:
        print(f"Không tìm thấy ảnh lá nào trong '{LEAF_SOURCE}'!")
        return

    # Lấy số lượng ảnh 2 bên bằng nhau để AI không bị thiên vị (tối đa 2000 ảnh/lớp)
    target_count = min(len(non_leaf_imgs), len(leaf_imgs), 2000)
    random.seed(42)
    selected_non_leaf = random.sample(non_leaf_imgs, target_count)
    selected_leaf = random.sample(leaf_imgs, target_count)

    if os.path.exists(OUTPUT_DIR):
        shutil.rmtree(OUTPUT_DIR)

    copy_split(selected_non_leaf, "khong_phai_la", "nonleaf")
    copy_split(selected_leaf, "la_cay", "leaf")

    print(f"Đã tạo xong '{OUTPUT_DIR}' với {target_count} ảnh/lớp (80% train / 20% val)!")


if __name__ == "__main__":
    main()