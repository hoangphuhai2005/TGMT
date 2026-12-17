# ---------- Giai đoạn 1: Build giao diện React (LeafGuard AI) ----------
FROM node:20-slim AS frontend-build
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# ---------- Giai đoạn 2: Chạy Backend AI + phục vụ giao diện ----------
FROM python:3.11-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY api_server.py .
COPY gatekeeper_model.pth .
COPY gatekeeper_classes.json .
COPY models_storage ./models_storage
COPY --from=frontend-build /frontend/dist ./frontend/dist

EXPOSE 7860
CMD ["uvicorn", "api_server:app", "--host", "0.0.0.0", "--port", "7860"]
