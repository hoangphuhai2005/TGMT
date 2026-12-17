import React, { useMemo, useState } from 'react';
import {
  Camera,
  Eye,
  Film,
  Image as ImageIcon,
  NotebookPen,
  Search,
  Trash2,
} from 'lucide-react';
import { SEVERITY_META } from '../data/diseasesData';
import { formatDateTimeVN } from '../services/storageService';

const SOURCE_OPTIONS = ['Tất cả', 'Ảnh', 'Video', 'Camera'];
const STATUS_OPTIONS = [
  { id: 'all', label: 'Tất cả trạng thái' },
  { id: 'healthy', label: 'Khỏe mạnh' },
  { id: 'diseased', label: 'Có bệnh' },
];

export default function HistoryPage({
  history,
  onSelectItem,
  onDeleteItem,
}) {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('Tất cả');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((item) => {
      const matchQuery =
        !q ||
        item.diseaseName.toLowerCase().includes(q) ||
        (item.scientificName || '').toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q);
      const matchSource = sourceFilter === 'Tất cả' || item.source === sourceFilter;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'healthy' && item.severity === 'healthy') ||
        (statusFilter === 'diseased' && item.severity !== 'healthy');
      return matchQuery && matchSource && matchStatus;
    });
  }, [history, search, sourceFilter, statusFilter]);

  const getSourceIcon = (source) => {
    if (source === 'Video') return Film;
    if (source === 'Camera') return Camera;
    return ImageIcon;
  };

  return (
    <div className="space-y-5">
      {/* Thanh tìm kiếm & Bộ lọc */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          {/* Search input */}
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên bệnh, tên khoa học hoặc ghi chú..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          {/* Bộ lọc trạng thái */}
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Số kết quả */}
          <div className="flex items-center justify-between md:col-span-3 md:justify-end">
            <span className="text-xs font-semibold text-slate-500">
              Hiển thị <strong className="text-slate-900">{filtered.length}</strong> / {history.length} bản ghi
            </span>
          </div>
        </div>

        {/* Pills lọc theo nguồn quét */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Nguồn quét:</span>
          {SOURCE_OPTIONS.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSourceFilter(src)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                sourceFilter === src
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {src}
            </button>
          ))}
        </div>
      </div>

      {/* Danh sách thẻ lịch sử */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-600">
            Không tìm thấy bản ghi lịch sử nào phù hợp với bộ lọc hiện tại.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const meta = SEVERITY_META[item.severity] || SEVERITY_META.moderate;
            const SourceIcon = getSourceIcon(item.source);
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300"
              >
                <div className="flex gap-3.5">
                  <img
                    src={item.thumbnail}
                    alt={item.diseaseName}
                    onClick={() => onSelectItem(item)}
                    className="h-24 w-24 shrink-0 cursor-pointer rounded-xl border border-slate-200 object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                        {item.severityLabel || meta.label}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        <SourceIcon className="h-3 w-3" />
                        {item.source}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="block truncate text-left text-base font-bold text-slate-900 hover:text-emerald-700"
                    >
                      {item.diseaseName}
                    </button>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Tin cậy: <strong className="text-emerald-700">{item.confidence}%</strong> •{' '}
                      {formatDateTimeVN(item.createdAt)}
                    </p>

                    {item.notes && (
                      <p className="mt-1.5 line-clamp-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                        <NotebookPen className="mr-1 inline h-3 w-3 text-emerald-700" />
                        {item.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Xem & Ghi chú
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label="Xóa bản ghi"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
