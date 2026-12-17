import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BellPlus,
  CheckCircle2,
  Clock,
  Info,
  ShieldCheck,
  Stethoscope,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { DISEASES, SEVERITY_META } from '../data/diseasesData';

export default function DiagnosisResultCard({
  result,
  onScheduleReminder,
  onSubmitActiveFeedback,
}) {
  const [activeInfoTab, setActiveInfoTab] = useState('symptoms');
  const [reminderAdded, setReminderAdded] = useState(false);

  // Active Feedback state
  const [feedbackVote, setFeedbackVote] = useState(null); // 'correct' | 'wrong' | null
  const [selectedCorrection, setSelectedCorrection] = useState('');
  const [customCorrection, setCustomCorrection] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Reset UI trạng thái khi có kết quả phân tích mới
  useEffect(() => {
    setActiveInfoTab('symptoms');
    setReminderAdded(false);
    setFeedbackVote(null);
    setSelectedCorrection('');
    setCustomCorrection('');
    setFeedbackSubmitted(false);
  }, [result?.id]);

  if (!result) return null;

  const severityMeta = SEVERITY_META[result.severity] || SEVERITY_META.moderate;

  const handleSchedule = () => {
    if (reminderAdded) return;
    onScheduleReminder(result);
    setReminderAdded(true);
  };

  const handleVoteCorrect = () => {
    setFeedbackVote('correct');
    setFeedbackSubmitted(true);
    onSubmitActiveFeedback(result.historyId, { isCorrect: true, correctedDisease: '' });
  };

  const handleSendCorrection = (e) => {
    e.preventDefault();
    const finalLabel =
      selectedCorrection === '__custom__' ? customCorrection.trim() : selectedCorrection;
    if (!finalLabel) return;
    setFeedbackSubmitted(true);
    onSubmitActiveFeedback(result.historyId, {
      isCorrect: false,
      correctedDisease: finalLabel,
    });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Header: Badge mức độ + Tên bệnh + Tên khoa học */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${severityMeta.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${severityMeta.dotClass}`} />
              {result.severityLabel || severityMeta.label}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              Cây: {result.crop}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
              <Clock className="h-3 w-3" />
              {result.inferenceMs} ms
            </span>
          </div>

          <h3 className="text-xl font-bold text-slate-900">{result.diseaseName}</h3>
          <p className="text-sm italic text-slate-500">{result.scientificName}</p>
        </div>

        {/* Confidence Big Number */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-right">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Độ tin cậy AI</div>
          <div className="text-2xl font-extrabold text-emerald-700">{result.confidence}%</div>
        </div>
      </div>

      {/* Thanh tiến trình Độ tin cậy */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600">
          <span>Mức độ khớp đặc trưng bệnh lý</span>
          <span className="font-bold text-slate-900">{result.confidence}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${severityMeta.barClass}`}
            style={{ width: `${Math.min(100, Math.max(0, result.confidence))}%` }}
          />
        </div>

        {result.alternatives?.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Khả năng khác:</span>
            {result.alternatives.map((alt) => (
              <span key={alt.diseaseId} className="rounded-lg bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                {alt.diseaseName} ({alt.confidence}%)
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 3 Tab thông tin bệnh lý: Triệu chứng / Nguyên nhân / Xử lý & Phòng ngừa */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
        <div className="mb-3 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-200/70 p-1">
          {[
            { id: 'symptoms', label: 'Triệu chứng', icon: Stethoscope },
            { id: 'causes', label: 'Nguyên nhân', icon: Info },
            { id: 'treatment', label: 'Xử lý & Phòng', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeInfoTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveInfoTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeInfoTab === 'symptoms' && (
          <ul className="space-y-2 text-sm text-slate-700">
            {(result.symptoms || []).map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}

        {activeInfoTab === 'causes' && (
          <ul className="space-y-2 text-sm text-slate-700">
            {(result.causes || []).map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}

        {activeInfoTab === 'treatment' && (
          <div className="space-y-3 text-sm text-slate-700">
            <div>
              <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                Hướng dẫn xử lý ngay
              </div>
              <ul className="space-y-1.5">
                {(result.treatment || []).map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {result.prevention?.length > 0 && (
              <div className="border-t border-slate-200 pt-2.5">
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Biện pháp phòng ngừa lâu dài
                </div>
                <ul className="space-y-1.5">
                  {result.prevention.map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nút Đặt lịch nhắc kiểm tra lại sau 3 ngày */}
      <button
        type="button"
        onClick={handleSchedule}
        disabled={reminderAdded}
        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
          reminderAdded
            ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'bg-emerald-700 text-white shadow-sm hover:bg-emerald-800 active:scale-[0.99]'
        }`}
      >
        {reminderAdded ? (
          <>
            <CheckCircle2 className="h-4 w-4" />
            Đã đặt lịch nhắc kiểm tra lại sau 3 ngày (xem trong Thông báo)
          </>
        ) : (
          <>
            <BellPlus className="h-4 w-4" />
            Đặt lịch nhắc kiểm tra lại sau 3 ngày
          </>
        )}
      </button>

      {/* Khối Active Feedback — Đánh giá độ chính xác AI */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        {feedbackSubmitted ? (
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>
              Cảm ơn bạn đã xác nhận! Phản hồi của bạn đã được lưu để nâng cao độ chính xác AI.
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-800">Kết quả này có chính xác không?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleVoteCorrect}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  Đúng
                </button>
                <button
                  type="button"
                  onClick={() => setFeedbackVote('wrong')}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    feedbackVote === 'wrong'
                      ? 'border-rose-300 bg-rose-50 text-rose-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-rose-50 hover:text-rose-700'
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  Sai
                </button>
              </div>
            </div>

            {feedbackVote === 'wrong' && (
              <form onSubmit={handleSendCorrection} className="space-y-2.5 border-t border-slate-200 pt-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Chọn hoặc nhập tên bệnh đúng thực tế:
                </label>
                <select
                  value={selectedCorrection}
                  onChange={(e) => setSelectedCorrection(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  required
                >
                  <option value="">-- Chọn tên bệnh đúng --</option>
                  {DISEASES.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({d.crop})
                    </option>
                  ))}
                  <option value="__custom__">Khác (tự nhập tên bệnh)...</option>
                </select>

                {selectedCorrection === '__custom__' && (
                  <input
                    type="text"
                    value={customCorrection}
                    onChange={(e) => setCustomCorrection(e.target.value)}
                    placeholder="Nhập tên bệnh bạn quan sát được..."
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    required
                  />
                )}

                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                >
                  Gửi phản hồi hiệu chỉnh
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
