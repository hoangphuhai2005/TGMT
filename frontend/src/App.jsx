import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import HistoryDetailModal from './components/HistoryDetailModal';
import Layout from './components/Layout';
import NotificationsDrawer from './components/NotificationsDrawer';
import DashboardPage from './pages/DashboardPage';
import DiagnosePage from './pages/DiagnosePage';
import FeedbackPage from './pages/FeedbackPage';
import HistoryPage from './pages/HistoryPage';
import LibraryPage from './pages/LibraryPage';
import {
  loadFeedbacks,
  loadHistory,
  loadNotifications,
  saveFeedbacks,
  saveHistory,
  saveNotifications,
} from './services/storageService';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [diagnoseTab, setDiagnoseTab] = useState('image');
  const [globalSearch, setGlobalSearch] = useState('');
  const [librarySearchQuery, setLibrarySearchQuery] = useState('');

  const [history, setHistory] = useState(() => loadHistory());
  const [notifications, setNotifications] = useState(() => loadNotifications());
  const [feedbacks, setFeedbacks] = useState(() => loadFeedbacks());

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Đồng bộ dữ liệu vào localStorage mỗi khi thay đổi
  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveNotifications(notifications);
  }, [notifications]);

  useEffect(() => {
    saveFeedbacks(feedbacks);
  }, [feedbacks]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  // Điều hướng nhanh sang Trung tâm Chẩn đoán ở đúng Tab (image / video / camera)
  const handleQuickDiagnose = (tab = 'image') => {
    setDiagnoseTab(tab);
    setActivePage('diagnose');
  };

  const handleGlobalSearchSubmit = () => {
    if (!globalSearch.trim()) return;
    setLibrarySearchQuery(globalSearch.trim());
    setActivePage('library');
  };

  // Thêm lịch sử mới & trả về id
  const handleAddHistory = (entry) => {
    const newId = `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem = {
      id: newId,
      createdAt: new Date().toISOString(),
      notes: '',
      feedback: null,
      ...entry,
    };
    setHistory((prev) => [newItem, ...prev]);
    return newId;
  };

  const handleUpdateHistoryNotes = (id, notes) => {
    setHistory((prev) => prev.map((item) => (item.id === id ? { ...item, notes } : item)));
    setSelectedHistoryItem((prev) => (prev && prev.id === id ? { ...prev, notes } : prev));
    showToast('Đã cập nhật ghi chú cá nhân.');
  };

  const handleDeleteHistoryItem = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    showToast('Đã xóa bản ghi khỏi lịch sử.');
  };

  // Lưu Active Feedback (Đúng / Sai + bệnh hiệu chỉnh) vào lịch sử
  const handleSubmitActiveFeedback = (historyId, feedbackObj) => {
    if (!historyId) return;
    setHistory((prev) =>
      prev.map((item) => (item.id === historyId ? { ...item, feedback: feedbackObj } : item))
    );
    showToast('Đã lưu phản hồi độ chính xác AI!');
  };

  // Thông báo
  const handleAddNotification = (notif) => {
    const item = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      read: false,
      ...notif,
    };
    setNotifications((prev) => [item, ...prev]);
  };

  const handleScheduleReminder = (result) => {
    const targetDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString('vi-VN');
    handleAddNotification({
      type: 'reminder',
      typeLabel: 'Nhắc kiểm tra lại cây',
      title: `Nhắc kiểm tra lại: ${result.diseaseName} (${targetDate})`,
      message: `Lịch hẹn sau 3 ngày để chụp lại lá ${result.crop.toLowerCase()} và theo dõi hiệu quả xử lý bệnh ${result.diseaseName}.`,
    });
    showToast(`Đã tạo lịch nhắc kiểm tra lại vào ngày ${targetDate}!`);
  };

  const handleMarkNotifRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAllNotifRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Đánh giá & Góp ý ứng dụng
  const handleSubmitAppFeedback = (fb) => {
    const item = {
      id: `fb-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...fb,
    };
    setFeedbacks((prev) => [item, ...prev]);
    showToast('Cảm ơn bạn đã gửi đánh giá cho LeafGuard AI!');
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <>
      <Layout
        activePage={activePage}
        onNavigate={setActivePage}
        onOpenCameraQuick={() => handleQuickDiagnose('camera')}
        unreadCount={unreadCount}
        onOpenNotifications={() => setIsNotifOpen(true)}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
        onGlobalSearchSubmit={handleGlobalSearchSubmit}
      >
        {activePage === 'dashboard' && (
          <DashboardPage
            history={history}
            feedbacks={feedbacks}
            onQuickDiagnose={handleQuickDiagnose}
            onNavigate={setActivePage}
            onSelectHistoryItem={setSelectedHistoryItem}
          />
        )}

        {activePage === 'diagnose' && (
          <DiagnosePage
            activeTab={diagnoseTab}
            onTabChange={setDiagnoseTab}
            onAddHistory={handleAddHistory}
            onAddNotification={handleAddNotification}
            onSubmitActiveFeedback={handleSubmitActiveFeedback}
            onScheduleReminder={handleScheduleReminder}
          />
        )}

        {activePage === 'history' && (
          <HistoryPage
            history={history}
            onSelectItem={setSelectedHistoryItem}
            onDeleteItem={handleDeleteHistoryItem}
          />
        )}

        {activePage === 'library' && (
          <LibraryPage
            initialSearch={librarySearchQuery}
            onQuickDiagnose={handleQuickDiagnose}
          />
        )}

        {activePage === 'feedback' && (
          <FeedbackPage
            feedbacks={feedbacks}
            onSubmitFeedback={handleSubmitAppFeedback}
          />
        )}
      </Layout>

      {/* Ngăn trượt Thông báo */}
      <NotificationsDrawer
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        notifications={notifications}
        onMarkRead={handleMarkNotifRead}
        onMarkAllRead={handleMarkAllNotifRead}
      />

      {/* Modal chi tiết Lịch sử */}
      <HistoryDetailModal
        item={selectedHistoryItem}
        onClose={() => setSelectedHistoryItem(null)}
        onUpdateNotes={handleUpdateHistoryNotes}
        onDelete={handleDeleteHistoryItem}
      />

      {/* Toast thông báo phản hồi tức thì */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl lg:bottom-6">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
