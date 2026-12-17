import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { DISEASE_MAP, SEVERITY_META } from '../data/diseasesData';
import { formatDateTimeVN } from '../services/storageService';

export default function HistoryDetailModal({
  item,
  onClose,
  onUpdateNotes,
  onDelete,
}) {
  const [notes, setNotes] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (item) {
      setNotes(item.notes || '');
      setSavedFlag(false);
      setConfirmDelete(false);
    }
  }, [item]);

  if (!item) return null;

  const diseaseInfo = DISEASE_MAP[item.diseaseId];
  const severityMeta = SEVERITY_META[item.severity] || SEVERITY_META.moderate;

  const handleSaveNote = (e) => {
    e.preventDefault();
    onUpdateNotes(item.id, notes.trim());
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} />

      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Chi tiết lần chẩn đoán</h3>
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              {formatDateTimeVN(item.createdAt)} • Nguồn: {item.source}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-5">
          <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
            <img
              src={item.thumbnail || diseaseInfo?.image}
              alt={item.diseaseName}
              className="h-48 w-full rounded-xl border border-slate-200 object-cover sm:h-44"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${severityMeta.badgeClass}`}
                >
                  <span className={`h-2 w-2 rounded-full ${severityMeta.dotClass}`} />
                  {item.severityLabel || severityMeta.label}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                  Tin cậy: {item.confidence}%
                </span>
              </div>

              <h4 className="text-xl font-bold text-slate-900">{item.diseaseName}</h4>
              <p className="text-sm italic text-slate-500">{item.scientificName}</p>

              {item.feedback && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  <strong>Phản hồi người dùng:</strong>{' '}
                  {item.feedback.isCorrect
                    ? 'Xác nhận AI đoán đúng'
                    : `Hiệu chỉnh sang: ${item.feedback.correctedDisease}`}
                </div>
              )}
            </div>
          </div>

          {/* Tóm tắt phác đồ xử lý */}
          {diseaseInfo && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                Hướng dẫn xử lý nhanh
              </div>
              <ul className="space-y-1 text-sm text-slate-700">
                {diseaseInfo.treatment.map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Ghi chú cá nhân */}
          <form onSubmit={handleSaveNote} className="space-y-2.5">
            <label className="block text-sm font-bold text-slate-800">
              Ghi chú cá nhân (vị trí luống, thuốc đã phun...)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Luống cà chua số 3, đã cắt tỉa lá gốc và phun thuốc gốc đồng sáng nay..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-800"
              >
                {savedFlag ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Đã lưu ghi chú
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Lưu ghi chú
                  </>
                )}
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Xóa ca quét này
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(item.id);
                      onClose();
                    }}
                    className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Xác nhận xóa
                  </button>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
