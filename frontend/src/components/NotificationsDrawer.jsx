import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCheck,
  Film,
  X,
} from 'lucide-react';
import { formatDateTimeVN } from '../services/storageService';

const TYPE_META = {
  video_done: {
    label: 'Phân tích video xong',
    icon: Film,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  reminder: {
    label: 'Nhắc kiểm tra lại cây',
    icon: CalendarClock,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  outbreak: {
    label: 'Cảnh báo dịch bệnh',
    icon: AlertTriangle,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export default function NotificationsDrawer({
  isOpen,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
}) {
  const [filterType, setFilterType] = useState('all');

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filtered =
    filterType === 'all'
      ? notifications
      : notifications.filter((n) => n.type === filterType);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Thông báo</h2>
              <p className="text-xs text-slate-500">
                {unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : 'Tất cả đã được đọc'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Actions + Filter */}
        <div className="space-y-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Lọc theo loại</span>
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Đánh dấu đã đọc tất cả
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'video_done', label: 'Video xong' },
              { id: 'reminder', label: 'Nhắc lịch' },
              { id: 'outbreak', label: 'Cảnh báo dịch' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  filterType === tab.id
                    ? 'bg-emerald-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
              <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm font-medium text-slate-600">Chưa có thông báo nào trong mục này.</p>
            </div>
          ) : (
            filtered.map((item) => {
              const meta = TYPE_META[item.type] || TYPE_META.reminder;
              const Icon = meta.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onMarkRead(item.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    item.read
                      ? 'border-slate-200 bg-white hover:bg-slate-50'
                      : 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      <Icon className="h-3 w-3" />
                      {item.typeLabel || meta.label}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {!item.read && (
                        <span
                          className="h-2.5 w-2.5 rounded-full bg-emerald-600 ring-4 ring-emerald-100"
                          title="Chưa đọc"
                        />
                      )}
                      <span className="text-[11px] text-slate-400">{formatDateTimeVN(item.createdAt)}</span>
                    </div>
                  </div>

                  <div className="text-sm font-bold text-slate-900">{item.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.message}</p>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
