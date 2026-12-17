import React from 'react';
import {
  Bell,
  BookOpen,
  Camera,
  History,
  LayoutDashboard,
  Leaf,
  MessageSquareHeart,
  ScanLine,
  Search,
  Sparkles,
} from 'lucide-react';

const PAGE_TITLES = {
  dashboard: { title: 'Tổng quan', subtitle: 'Theo dõi sức khỏe vườn cây và thống kê chẩn đoán' },
  diagnose: { title: 'Trung tâm Chẩn đoán AI', subtitle: 'Phân tích nhanh qua ảnh, video hoặc camera trực tiếp' },
  history: { title: 'Lịch sử chẩn đoán', subtitle: 'Tra cứu lại các ca quét và quản lý ghi chú vườn cây' },
  library: { title: 'Thư viện bệnh cây', subtitle: 'Cẩm nang triệu chứng và phác đồ xử lý chuẩn nông học' },
  feedback: { title: 'Đánh giá & Góp ý', subtitle: 'Giúp LeafGuard AI cải thiện độ chính xác mỗi ngày' },
};

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Trang chủ', icon: LayoutDashboard },
  { id: 'diagnose', label: 'Chẩn đoán AI', icon: ScanLine },
  { id: 'history', label: 'Lịch sử', icon: History },
  { id: 'library', label: 'Thư viện bệnh', icon: BookOpen },
  { id: 'feedback', label: 'Đánh giá', icon: MessageSquareHeart },
];

export default function Layout({
  activePage,
  onNavigate,
  onOpenCameraQuick,
  unreadCount,
  onOpenNotifications,
  globalSearch,
  onGlobalSearchChange,
  onGlobalSearchSubmit,
  children,
}) {
  const pageMeta = PAGE_TITLES[activePage] || PAGE_TITLES.dashboard;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* ================= DESKTOP SIDEBAR (lg+) ================= */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900">LeafGuard AI</div>
            <div className="text-xs font-medium text-emerald-700">AgriTech Chẩn đoán lá</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5 px-3 py-4">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Tip Card */}
        <div className="p-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" />
              Mẹo quét ngoài vườn
            </div>
            <p className="text-xs leading-relaxed text-emerald-900/80">
              Giữ lá ở giữa khung ngắm dưới ánh sáng tự nhiên và tránh rung tay để AI nhận diện đạt trên 95%.
            </p>
          </div>
        </div>
      </aside>

      {/* ================= MAIN SHELL ================= */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Topbar (Desktop & Mobile) */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-8">
          {/* Left: Brand on mobile / Page Title on Desktop */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white lg:hidden"
              aria-label="Trang chủ LeafGuard AI"
            >
              <Leaf className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-slate-900 lg:text-lg">{pageMeta.title}</h1>
              <p className="hidden truncate text-xs text-slate-500 sm:block">{pageMeta.subtitle}</p>
            </div>
          </div>

          {/* Right: Quick Search (Desktop) + Notification Bell */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onGlobalSearchSubmit();
              }}
              className="relative hidden md:block"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Tìm nhanh bệnh cây..."
                className="h-10 w-64 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </form>

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Mở thông báo"
              className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 hover:text-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white shadow-sm">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Page Content (extra bottom padding on mobile for bottom nav) */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-6">
          {children}
        </main>
      </div>

      {/* ================= MOBILE BOTTOM NAVIGATION BAR (< lg) ================= */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
          {/* 1. Trang chủ */}
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
              activePage === 'dashboard' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>Trang chủ</span>
          </button>

          {/* 2. Lịch sử */}
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
              activePage === 'history' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <History className="h-5 w-5" />
            <span>Lịch sử</span>
          </button>

          {/* 3. Nút Quét Camera nổi bật ở giữa */}
          <div className="flex flex-col items-center justify-center">
            <button
              type="button"
              onClick={onOpenCameraQuick}
              aria-label="Mở Camera quét lá cây"
              className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full border-4 border-slate-50 bg-emerald-700 text-white shadow-lg shadow-emerald-700/35 transition active:scale-95"
            >
              <Camera className="h-6 w-6" />
            </button>
            <span className="mt-0.5 text-[10px] font-bold text-emerald-700">Quét AI</span>
          </div>

          {/* 4. Thư viện */}
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
              activePage === 'library' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <BookOpen className="h-5 w-5" />
            <span>Thư viện</span>
          </button>

          {/* 5. Đánh giá */}
          <button
            type="button"
            onClick={() => onNavigate('feedback')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
              activePage === 'feedback' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <MessageSquareHeart className="h-5 w-5" />
            <span>Đánh giá</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
