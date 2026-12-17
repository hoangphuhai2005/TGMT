/**
 * Dịch vụ AI cho LeafGuard AI (Hỗ trợ tự động chuyển đổi giữa API Backend thật & Mock AI).
 *
 * - Khi khai báo biến môi trường `VITE_API_URL` trong file `.env` (ví dụ: http://localhost:8000
 *   hoặc link Hugging Face Spaces của `C:\TGMT\api_server.py`), ứng dụng sẽ gọi trực tiếp
 *   các model bạn đã train (`model.pth`, `gatekeeper_model.pth`, `yolo_best.pt`).
 * - Khi chưa khai báo `VITE_API_URL`, ứng dụng chạy ở chế độ giả lập (delay 1.5s) để test UI.
 */

import { DISEASES, DISEASE_MAP } from '../data/diseasesData';

// Khi build production và được phục vụ bởi api_server.py (cùng 1 địa chỉ), tự gọi API cùng origin.
// Khi chạy `npm run dev` không có VITE_API_URL -> dùng Mock AI để test giao diện.
const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD && typeof window !== 'undefined' ? window.location.origin : '')
).replace(/\/+$/, '');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const isRealApiEnabled = Boolean(API_BASE_URL);

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function pickDiseaseFromHint(filename = '') {
  const lower = filename.toLowerCase();
  if (lower.includes('healthy') || lower.includes('khoe') || lower.includes('tot')) {
    return DISEASE_MAP['healthy-leaf'];
  }
  if (lower.includes('late') || lower.includes('moc') || lower.includes('suong')) {
    return DISEASE_MAP['tomato-late-blight'];
  }
  if (lower.includes('early') || lower.includes('dom') || lower.includes('blight')) {
    return DISEASE_MAP['tomato-early-blight'];
  }
  if (lower.includes('rust') || lower.includes('ngo') || lower.includes('gi')) {
    return DISEASE_MAP['corn-common-rust'];
  }
  if (lower.includes('rice') || lower.includes('lua') || lower.includes('chay')) {
    return DISEASE_MAP['rice-bacterial-blight'];
  }
  if (lower.includes('phan') || lower.includes('mildew') || lower.includes('bi')) {
    return DISEASE_MAP['cucurbit-powdery-mildew'];
  }
  if (lower.includes('curl') || lower.includes('xoan') || lower.includes('virus')) {
    return DISEASE_MAP['tomato-yellow-curl'];
  }

  const pool = [
    'tomato-early-blight',
    'tomato-late-blight',
    'healthy-leaf',
    'corn-common-rust',
    'cucurbit-powdery-mildew',
    'tomato-yellow-curl',
  ];
  return DISEASE_MAP[pool[Math.floor(Math.random() * pool.length)]];
}

function formatSeconds(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function buildAlternatives(primary) {
  const others = DISEASES.filter((d) => d.id !== primary.id)
    .sort(() => 0.5 - Math.random())
    .slice(0, 2);
  const rem = Number((100 - primary.confidence).toFixed(1));
  const alt1 = Number(Math.max(1.2, rem * 0.65).toFixed(1));
  const alt2 = Number(Math.max(0.5, rem - alt1).toFixed(1));

  return [
    { diseaseId: others[0].id, diseaseName: others[0].name, confidence: alt1 },
    { diseaseId: others[1].id, diseaseName: others[1].name, confidence: alt2 },
  ];
}

/**
 * Phân tích 1 ảnh lá cây (gọi API thật nếu có VITE_API_URL, ngược lại chạy Mock AI 1.5s)
 */
export async function analyzeImage(fileOrDataUrl, plant = 'tomato') {
  if (API_BASE_URL) {
    const formData = new FormData();
    if (fileOrDataUrl instanceof File || fileOrDataUrl instanceof Blob) {
      formData.append('file', fileOrDataUrl, fileOrDataUrl.name || 'leaf.jpg');
    } else if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:')) {
      formData.append('file', dataUrlToBlob(fileOrDataUrl), 'camera_capture.jpg');
    }
    formData.append('plant', plant);

    if (formData.has('file')) {
      const res = await fetch(`${API_BASE_URL}/api/predict-image`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Không thể kết nối máy chủ AI');
      }
      return await res.json();
    }
  }

  // Fallback: Mock AI (độ trễ 1.5s)
  await wait(1500);
  const fileName = typeof fileOrDataUrl === 'string' ? fileOrDataUrl : fileOrDataUrl?.name || '';
  const disease = pickDiseaseFromHint(fileName);
  const confidence = Number((86 + Math.random() * 12.5).toFixed(1));
  const inferenceMs = Math.floor(95 + Math.random() * 90);

  return {
    id: `scan-${Date.now()}`,
    diseaseId: disease.id,
    diseaseName: disease.name,
    scientificName: disease.scientificName,
    crop: disease.crop,
    severity: disease.severity,
    severityLabel: disease.severityLabel,
    confidence,
    inferenceMs,
    symptoms: disease.symptoms,
    causes: disease.causes,
    treatment: disease.treatment,
    prevention: disease.prevention,
    alternatives: buildAlternatives({ ...disease, confidence }),
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Phân tích Video theo tốc độ lấy mẫu khung hình
 */
export async function analyzeVideo(file, { fps = 1, durationSec = 12, plant = 'tomato' } = {}) {
  if (API_BASE_URL && (file instanceof File || file instanceof Blob)) {
    const formData = new FormData();
    formData.append('file', file, file.name || 'video.mp4');
    formData.append('fps', String(fps));
    formData.append('plant', plant);

    const res = await fetch(`${API_BASE_URL}/api/predict-video`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || 'Không thể phân tích video trên máy chủ AI');
    }
    return await res.json();
  }

  // Fallback: Mock AI (độ trễ 1.5s)
  await wait(1500);
  const safeDuration = Math.max(4, Math.min(Math.round(durationSec || 12), 180));
  const stepSec = Math.max(1, Math.round(1 / fps));
  const samplePoints = [];

  for (
    let s = 1;
    s <= safeDuration && samplePoints.length < 8;
    s += Math.max(stepSec, Math.floor(safeDuration / 6) || 1)
  ) {
    samplePoints.push(s);
  }
  if (samplePoints.length === 0) samplePoints.push(1, 3, 5);

  const candidateIds = [
    'tomato-early-blight',
    'healthy-leaf',
    'tomato-late-blight',
    'tomato-early-blight',
    'healthy-leaf',
  ];

  const timeline = samplePoints.map((sec, idx) => {
    const disease = DISEASE_MAP[candidateIds[idx % candidateIds.length]];
    const confidence = Number((84 + Math.random() * 14.5).toFixed(1));
    return {
      id: `tl-${sec}-${idx}`,
      seconds: sec,
      timestamp: formatSeconds(sec),
      diseaseId: disease.id,
      diseaseName: disease.name,
      scientificName: disease.scientificName,
      crop: disease.crop,
      severity: disease.severity,
      severityLabel: disease.severityLabel,
      confidence,
    };
  });

  const statsMap = {};
  timeline.forEach((item) => {
    if (!statsMap[item.diseaseId]) {
      const ref = DISEASE_MAP[item.diseaseId];
      statsMap[item.diseaseId] = {
        diseaseId: item.diseaseId,
        diseaseName: item.diseaseName,
        scientificName: item.scientificName,
        crop: item.crop,
        severity: item.severity,
        severityLabel: item.severityLabel,
        count: 0,
        confSum: 0,
        symptoms: ref.symptoms,
        causes: ref.causes,
        treatment: ref.treatment,
        prevention: ref.prevention,
      };
    }
    statsMap[item.diseaseId].count += 1;
    statsMap[item.diseaseId].confSum += item.confidence;
  });

  const summary = Object.values(statsMap)
    .map((entry) => ({
      ...entry,
      avgConfidence: Number((entry.confSum / entry.count).toFixed(1)),
    }))
    .sort((a, b) => {
      if (a.severity === 'healthy' && b.severity !== 'healthy') return 1;
      if (a.severity !== 'healthy' && b.severity === 'healthy') return -1;
      return b.count - a.count;
    });

  return {
    id: `vscan-${Date.now()}`,
    fileName: file?.name || 'video_vuon_cay.mp4',
    fps,
    durationSec: safeDuration,
    totalFrames: Math.max(timeline.length, Math.round(safeDuration * fps)),
    inferenceMs: Math.floor(110 + Math.random() * 80),
    dominantDisease: summary[0],
    summary,
    timeline,
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Quét khung hình nhanh cho chế độ Camera Live Scan (2.5 giây/lần)
 */
export async function analyzeLiveFrame(frameDataUrl, plant = 'tomato') {
  if (API_BASE_URL && typeof frameDataUrl === 'string' && frameDataUrl.startsWith('data:')) {
    const formData = new FormData();
    formData.append('file', dataUrlToBlob(frameDataUrl), 'live_frame.jpg');
    formData.append('plant', plant);

    const res = await fetch(`${API_BASE_URL}/api/predict-live`, {
      method: 'POST',
      body: formData,
    });
    if (res.ok) {
      return await res.json();
    }
  }

  await wait(450);
  const pool = ['healthy-leaf', 'tomato-early-blight', 'tomato-late-blight', 'cucurbit-powdery-mildew'];
  const disease = DISEASE_MAP[pool[Math.floor(Math.random() * pool.length)]];
  const confidence = Number((85 + Math.random() * 13.5).toFixed(1));

  return {
    id: `live-${Date.now()}`,
    diseaseId: disease.id,
    diseaseName: disease.name,
    scientificName: disease.scientificName,
    crop: disease.crop,
    severity: disease.severity,
    severityLabel: disease.severityLabel,
    confidence,
    inferenceMs: Math.floor(75 + Math.random() * 55),
    symptoms: disease.symptoms,
    causes: disease.causes,
    treatment: disease.treatment,
    prevention: disease.prevention,
    alternatives: buildAlternatives({ ...disease, confidence }),
    analyzedAt: new Date().toISOString(),
  };
}
