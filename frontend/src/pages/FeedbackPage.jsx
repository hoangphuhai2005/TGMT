import React, { useMemo, useState } from 'react';
import { CheckCircle2, Send, Star, User } from 'lucide-react';
import { formatDateTimeVN } from '../services/storageService';

const CATEGORIES = ['Độ chính xác AI', 'Giao diện', 'Tốc độ', 'Tính năng mới'];
const STAR_LABELS = {
  1: 'Rất chưa hài lòng',
  2: 'Cần cải thiện nhiều',
  3: 'Bình thường',
  4: 'Hài lòng',
  5: 'Xuất sắc',
};

export default function FeedbackPage({ feedbacks, onSubmitFeedback }) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState('Độ chính xác AI');
  const [author, setAuthor] = useState('');
  const [comment, setComment] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const stats = useMemo(() => {
    if (feedbacks.length === 0) {
      return { avg: 0, counts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    }
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    feedbacks.forEach((f) => {
      sum += f.rating;
      if (counts[f.rating] !== undefined) counts[f.rating] += 1;
    });
    return {
      avg: Number((sum / feedbacks.length).toFixed(1)),
      counts,
    };
  }, [feedbacks]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    onSubmitFeedback({
      author: author.trim() || 'Người dùng vườn cây',
      rating,
      category,
      comment: comment.trim(),
    });

    setComment('');
    setAuthor('');
    setRating(5);
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 3000);
  };

  const activeStar = hoverRating || rating;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Form gửi đánh giá & góp ý */}
      <div className="lg:col-span-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">Gửi đánh giá & Góp ý</h2>
            <p className="text-xs text-slate-500">
              Ý kiến của bạn giúp LeafGuard AI ngày càng chính xác và hữu ích hơn ngoài đồng ruộng.
            </p>
          </div>

          {/* Chọn 1-5 sao */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Mức độ hài lòng của bạn
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  aria-label={`Chọn ${star} sao`}
                  className="rounded-lg p-1 transition hover:scale-110"
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= activeStar
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-bold text-amber-600">
                {STAR_LABELS[activeStar]}
              </span>
            </div>
          </div>

          {/* Chọn danh mục góp ý */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Danh mục góp ý
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    category === cat
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Tên người gửi (tuỳ chọn) */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Tên của bạn (không bắt buộc)
            </label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Ví dụ: Anh Hùng — Nông trại Đà Lạt"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          {/* Nội dung nhận xét */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Nội dung nhận xét <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Chia sẻ trải nghiệm thực tế của bạn khi quét lá cây, tốc độ xử lý hoặc loại cây bạn muốn bổ sung..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          {submittedNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Cảm ơn bạn! Đánh giá đã được ghi nhận ngay lập tức.
            </div>
          )}

          <button
            type="submit"
            disabled={!comment.trim()}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Gửi đánh giá
          </button>
        </form>
      </div>

      {/* Điểm trung bình & Danh sách đánh giá gần đây */}
      <div className="space-y-5 lg:col-span-7">
        {/* Điểm trung bình */}
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[160px_1fr] sm:items-center">
          <div className="rounded-2xl bg-emerald-50 p-4 text-center">
            <div className="text-4xl font-extrabold text-emerald-800">{stats.avg}</div>
            <div className="mt-1 flex items-center justify-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`h-4 w-4 ${
                    s <= Math.round(stats.avg) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
            <div className="mt-1 text-xs font-semibold text-emerald-700">
              {feedbacks.length} lượt đánh giá
            </div>
          </div>

          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.counts[star] || 0;
              const pct = feedbacks.length > 0 ? Math.round((count / feedbacks.length) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2.5 text-xs">
                  <span className="w-10 font-bold text-slate-600">{star} sao</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-semibold text-slate-500">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Danh sách các đánh giá gần đây */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900">Đánh giá gần đây</h3>
          {feedbacks.map((fb) => (
            <div
              key={fb.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{fb.author}</div>
                    <div className="text-[11px] text-slate-400">{formatDateTimeVN(fb.createdAt)}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {fb.category}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= fb.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{fb.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
