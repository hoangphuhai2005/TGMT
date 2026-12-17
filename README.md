# 🌿 LeafGuard AI — Chẩn đoán bệnh trên lá cây (1 project duy nhất)

```text
C:\TGMT\
├── frontend\            Giao diện React (LeafGuard AI)
├── models_storage\      Model từng cây (model.pth, info.json, yolo_best.pt)
├── gatekeeper_model.pth Bộ lọc lá cây
├── api_server.py        1 server: API AI + phục vụ giao diện Web
├── app.py               Bản Streamlit cũ (tùy chọn)
├── train*.py            Script huấn luyện
└── Dockerfile           Build frontend + chạy backend trong 1 lần
```

## Chạy trên máy (cần Python + Node.js, máy không bị chặn torch)
```powershell
cd C:\TGMT\frontend
npm.cmd install
npm.cmd run build
cd C:\TGMT
py -3.11 -m pip install -r requirements.txt
py -3.11 -m uvicorn api_server:app --port 8000
```
Mở http://localhost:8000 — giao diện và AI chạy chung 1 địa chỉ.

## Đưa lên mạng (khuyên dùng — có HTTPS cho camera điện thoại)
Tạo Hugging Face Space loại **Docker**, đẩy toàn bộ thư mục `C:\TGMT` lên (các thư mục ảnh nặng đã bị loại trừ bởi `.gitignore`/`.dockerignore`). Space tự build và cho 1 đường link duy nhất.
