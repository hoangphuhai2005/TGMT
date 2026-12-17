import {
  INITIAL_FEEDBACKS,
  INITIAL_HISTORY,
  INITIAL_NOTIFICATIONS,
} from '../data/diseasesData';

const KEYS = {
  HISTORY: 'leafguard_history_v1',
  NOTIFICATIONS: 'leafguard_notifications_v1',
  FEEDBACKS: 'leafguard_feedbacks_v1',
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Nếu vượt dung lượng localStorage (do ảnh base64 lớn), tự động cắt gọn bản ghi cũ
    if (Array.isArray(value) && value.length > 15) {
      try {
        localStorage.setItem(key, JSON.stringify(value.slice(0, 15)));
      } catch {
        // ignore quota error
      }
    }
  }
}

export function loadHistory() {
  return readStorage(KEYS.HISTORY, INITIAL_HISTORY);
}

export function saveHistory(items) {
  writeStorage(KEYS.HISTORY, items);
}

export function loadNotifications() {
  return readStorage(KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
}

export function saveNotifications(items) {
  writeStorage(KEYS.NOTIFICATIONS, items);
}

export function loadFeedbacks() {
  return readStorage(KEYS.FEEDBACKS, INITIAL_FEEDBACKS);
}

export function saveFeedbacks(items) {
  writeStorage(KEYS.FEEDBACKS, items);
}

/**
 * Thu nhỏ ảnh trước khi lưu vào localStorage để không đầy bộ nhớ trình duyệt
 */
export function compressImageToDataUrl(imageSource, maxSize = 320) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => resolve(imageSource);
    img.src = imageSource;
  });
}

export function formatDateTimeVN(isoString) {
  try {
    const d = new Date(isoString);
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}
