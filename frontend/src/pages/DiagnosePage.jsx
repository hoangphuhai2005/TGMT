import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Loader2,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Sparkles,
  SwitchCamera,
  Upload,
} from 'lucide-react';
import DiagnosisResultCard from '../components/DiagnosisResultCard';
import { DISEASE_MAP, SEVERITY_META } from '../data/diseasesData';
import {
  analyzeImage,
  analyzeLiveFrame,
  analyzeVideo,
} from '../services/mockAiService';
import { compressImageToDataUrl } from '../services/storageService';

export default function DiagnosePage({
  activeTab,
  onTabChange,
  onAddHistory,
  onAddNotification,
  onSubmitActiveFeedback,
  onScheduleReminder,
}) {
  // ================= TAB A: ẢNH =================
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isDraggingImg, setIsDraggingImg] = useState(false);
  const [isAnalyzingImg, setIsAnalyzingImg] = useState(false);
  const [imageResult, setImageResult] = useState(null);
  const imageInputRef = useRef(null);

  // ================= TAB B: VIDEO =================
  const [videoFile, setVideoFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoDuration, setVideoDuration] = useState(12);
  const [videoFps, setVideoFps] = useState(1);
  const [isAnalyzingVideo, setIsAnalyzingVideo] = useState(false);
  const [videoResult, setVideoResult] = useState(null);
  const [activeTimelineId, setActiveTimelineId] = useState(null);
  const videoRef = useRef(null);
  const videoInputRef = useRef(null);

  // ================= TAB C: CAMERA WEBRTC =================
  const [facingMode, setFacingMode] = useState('environment');
  const [cameraError, setCameraError] = useState('');
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [liveScanEnabled, setLiveScanEnabled] = useState(false);
  const [liveOverlayResult, setLiveOverlayResult] = useState(null);
  const [isLiveScanningFrame, setIsLiveScanningFrame] = useState(false);
  const [frozenPhoto, setFrozenPhoto] = useState('');
  const [isAnalyzingCamera, setIsAnalyzingCamera] = useState(false);
  const [cameraResult, setCameraResult] = useState(null);

  const camVideoRef = useRef(null);
  const camCanvasRef = useRef(null);
  const streamRef = useRef(null);

  // Dọn ObjectURL video khi đổi file hoặc unmount
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  // ---------- XỬ LÝ TAB A: ẢNH ----------
  const handleSelectImageFile = (file) => {
    if (!file) return;
    const valid = ['image/jpeg', 'image/png', 'image/webp'];
    if (!valid.includes(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setImageFile(file);
      setImagePreview(e.target.result);
      setImageResult(null);
    };
    reader.readAsDataURL(file);
  };

  const handleUseSampleImage = () => {
    const sample = DISEASE_MAP['tomato-early-blight'];
    setImageFile({ name: 'mau_dom_la_som_ca_chua.jpg' });
    setImagePreview(sample.image);
    setImageResult(null);
  };

  const handleAnalyzeImage = async () => {
    if (!imagePreview || isAnalyzingImg) return;
    setIsAnalyzingImg(true);
    setImageResult(null);

    try {
      const res = await analyzeImage(imageFile);
      const compactThumb = await compressImageToDataUrl(imagePreview, 320);
      const historyId = onAddHistory({
        diseaseId: res.diseaseId,
        diseaseName: res.diseaseName,
        scientificName: res.scientificName,
        crop: res.crop,
        severity: res.severity,
        severityLabel: res.severityLabel,
        confidence: res.confidence,
        source: 'Ảnh',
        inferenceMs: res.inferenceMs,
        thumbnail: compactThumb,
        notes: '',
      });
      setImageResult({ ...res, historyId });
    } finally {
      setIsAnalyzingImg(false);
    }
  };

  // ---------- XỬ LÝ TAB B: VIDEO ----------
  const handleSelectVideoFile = (file) => {
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoUrl(url);
    setVideoResult(null);
    setActiveTimelineId(null);
  };

  const handleAnalyzeVideo = async () => {
    if (!videoFile || isAnalyzingVideo) return;
    setIsAnalyzingVideo(true);
    setVideoResult(null);

    try {
      const res = await analyzeVideo(videoFile, {
        fps: videoFps,
        durationSec: videoDuration || 12,
      });
      setVideoResult(res);

      const dom = res.dominantDisease;
      const refDisease = DISEASE_MAP[dom.diseaseId];
      onAddHistory({
        diseaseId: dom.diseaseId,
        diseaseName: dom.diseaseName,
        scientificName: dom.scientificName,
        crop: dom.crop,
        severity: dom.severity,
        severityLabel: dom.severityLabel,
        confidence: dom.avgConfidence,
        source: 'Video',
        inferenceMs: res.inferenceMs,
        thumbnail: refDisease?.image || '',
        notes: `Quét video "${videoFile.name}" (${res.fps} khung/giây, ${res.timeline.length} mốc phân tích).`,
      });

      onAddNotification({
        type: 'video_done',
        typeLabel: 'Phân tích video xong',
        title: `Hoàn tất phân tích video ${videoFile.name}`,
        message: `Kết quả nổi bật: ${dom.diseaseName} (${dom.avgConfidence}%), gồm ${res.timeline.length} mốc thời gian trong video.`,
      });
    } finally {
      setIsAnalyzingVideo(false);
    }
  };

  const handleSeekToTimestamp = (item) => {
    setActiveTimelineId(item.id);
    if (videoRef.current) {
      videoRef.current.currentTime = item.seconds;
      videoRef.current.play().catch(() => {});
    }
  };

  // ---------- XỬ LÝ TAB C: CAMERA WEBRTC ----------
  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (camVideoRef.current) {
      camVideoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }, []);

  const startCameraStream = useCallback(
    async (mode = facingMode) => {
      stopCameraStream();
      setCameraError('');
      setIsCameraStarting(true);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setIsCameraStarting(false);
        setCameraError(
          'Trình duyệt hoặc thiết bị hiện tại không hỗ trợ truy cập Camera trực tiếp (hoặc trang chưa chạy qua kết nối bảo mật HTTPS).'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (camVideoRef.current) {
          camVideoRef.current.srcObject = stream;
          await camVideoRef.current.play().catch(() => {});
        }
        setIsCameraActive(true);
      } catch (err) {
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setCameraError(
            'Bạn đã từ chối quyền truy cập Camera. Vui lòng cấp quyền Camera trong cài đặt trình duyệt rồi thử lại, hoặc chuyển sang chế độ Tải ảnh / Tải video.'
          );
        } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
          setCameraError(
            'Không tìm thấy Camera trên thiết bị này (thường gặp trên máy tính để bàn không có webcam). Bạn có thể chuyển nhanh sang chế độ Tải ảnh hoặc Tải video bên dưới.'
          );
        } else {
          setCameraError(
            'Không thể khởi động Camera lúc này (có thể đang được ứng dụng khác sử dụng). Hãy thử tải lại hoặc dùng tab Tải ảnh / Tải video.'
          );
        }
      } finally {
        setIsCameraStarting(false);
      }
    },
    [facingMode, stopCameraStream]
  );

  // Tự bật/tắt camera khi chuyển Tab C
  useEffect(() => {
    if (activeTab === 'camera' && !frozenPhoto) {
      startCameraStream(facingMode);
    } else {
      setLiveScanEnabled(false);
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [activeTab, facingMode, frozenPhoto, startCameraStream, stopCameraStream]);

  // Chế độ Live Scan: tự động chụp & cập nhật nhãn bệnh mỗi 2.5 giây
  useEffect(() => {
    if (activeTab !== 'camera' || !liveScanEnabled || !isCameraActive || frozenPhoto) {
      return undefined;
    }

    let cancelled = false;
    const runLiveTick = async () => {
      if (cancelled) return;
      setIsLiveScanningFrame(true);
      try {
        const frameDataUrl = captureFrameFromVideo();
        const res = await analyzeLiveFrame(frameDataUrl);
        if (!cancelled) {
          setLiveOverlayResult(res);
        }
      } finally {
        if (!cancelled) setIsLiveScanningFrame(false);
      }
    };

    runLiveTick();
    const timer = setInterval(runLiveTick, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeTab, liveScanEnabled, isCameraActive, frozenPhoto]);

  const captureFrameFromVideo = () => {
    const videoEl = camVideoRef.current;
    const canvasEl = camCanvasRef.current;
    if (!videoEl || !canvasEl || videoEl.videoWidth === 0) return '';
    canvasEl.width = videoEl.videoWidth;
    canvasEl.height = videoEl.videoHeight;
    const ctx = canvasEl.getContext('2d');
    ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
    return canvasEl.toDataURL('image/jpeg', 0.85);
  };

  const handleCaptureAndAnalyze = async () => {
    const dataUrl = captureFrameFromVideo();
    if (!dataUrl) return;

    setLiveScanEnabled(false);
    setFrozenPhoto(dataUrl);
    setCameraResult(null);
    setIsAnalyzingCamera(true);
    stopCameraStream();

    try {
      const res = await analyzeImage(dataUrl);
      const compactThumb = await compressImageToDataUrl(dataUrl, 320);
      const historyId = onAddHistory({
        diseaseId: res.diseaseId,
        diseaseName: res.diseaseName,
        scientificName: res.scientificName,
        crop: res.crop,
        severity: res.severity,
        severityLabel: res.severityLabel,
        confidence: res.confidence,
        source: 'Camera',
        inferenceMs: res.inferenceMs,
        thumbnail: compactThumb,
        notes: '',
      });
      setCameraResult({ ...res, historyId });
    } finally {
      setIsAnalyzingCamera(false);
    }
  };

  const handleSaveLiveOverlayResult = async () => {
    if (!liveOverlayResult) return;
    const snap = captureFrameFromVideo();
    const thumb = snap
      ? await compressImageToDataUrl(snap, 320)
      : DISEASE_MAP[liveOverlayResult.diseaseId]?.image || '';

    const historyId = onAddHistory({
      diseaseId: liveOverlayResult.diseaseId,
      diseaseName: liveOverlayResult.diseaseName,
      scientificName: liveOverlayResult.scientificName,
      crop: liveOverlayResult.crop,
      severity: liveOverlayResult.severity,
      severityLabel: liveOverlayResult.severityLabel,
      confidence: liveOverlayResult.confidence,
      source: 'Camera',
      inferenceMs: liveOverlayResult.inferenceMs,
      thumbnail: thumb,
      notes: 'Lưu từ chế độ Quét tự động (Live Scan).',
    });

    setLiveScanEnabled(false);
    setFrozenPhoto(snap || thumb);
    setCameraResult({ ...liveOverlayResult, historyId });
    stopCameraStream();
  };

  const handleRetakeCamera = () => {
    setFrozenPhoto('');
    setCameraResult(null);
    setLiveOverlayResult(null);
  };

  const handleFlipCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  return (
    <div className="space-y-5">
      {/* 3 Tab Điều hướng Trung tâm Chẩn đoán */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
        {[
          { id: 'image', label: 'Chẩn đoán Ảnh', shortLabel: 'Ảnh', icon: ImageIcon },
          { id: 'video', label: 'Chẩn đoán Video', shortLabel: 'Video', icon: Film },
          { id: 'camera', label: 'Camera trực tiếp', shortLabel: 'Camera', icon: Camera },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                isActive
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB A: CHẨN ĐOÁN QUA ẢNH                                          */}
      {/* ================================================================= */}
      {activeTab === 'image' && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Cột trái: Vùng tải ảnh & hiệu ứng laser */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Tải ảnh lá cây</h2>
                {imagePreview ? (
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={isAnalyzingImg}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Đổi ảnh
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleUseSampleImage}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Dùng ảnh mẫu
                  </button>
                )}
              </div>

              <input
                ref={imageInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(e) => handleSelectImageFile(e.target.files?.[0])}
                className="hidden"
              />

              {!imagePreview ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingImg(true);
                  }}
                  onDragLeave={() => setIsDraggingImg(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingImg(false);
                    handleSelectImageFile(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => imageInputRef.current?.click()}
                  className={`flex min-h-[270px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                    isDraggingImg
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : 'border-slate-300 bg-slate-50/70 hover:border-emerald-500 hover:bg-emerald-50/30'
                  }`}
                >
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                    <Upload className="h-7 w-7" />
                  </div>
                  <p className="text-sm font-bold text-slate-800">
                    Kéo thả ảnh lá cây vào đây hoặc bấm để chọn
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Hỗ trợ định dạng JPG, PNG, WEBP • Khuyên chụp cận cảnh 1 chiếc lá rõ nét
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Khung xem trước + hiệu ứng tia Laser quét */}
                  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
                    <img
                      src={imagePreview}
                      alt="Ảnh lá cây xem trước"
                      className="mx-auto max-h-[340px] w-full object-contain"
                    />

                    {isAnalyzingImg && (
                      <div className="pointer-events-none absolute inset-0 bg-emerald-950/30">
                        <div className="animate-laser-scan absolute inset-x-0 h-1 bg-emerald-400 shadow-[0_0_18px_4px_rgba(52,211,153,0.9)]" />
                        <div className="absolute inset-x-0 bottom-3 flex justify-center">
                          <span className="inline-flex items-center gap-2 rounded-full bg-slate-900/85 px-4 py-1.5 text-xs font-bold text-emerald-300 backdrop-blur">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            AI đang quét đặc trưng vết bệnh...
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleAnalyzeImage}
                    disabled={isAnalyzingImg}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isAnalyzingImg ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Đang phân tích bằng AI...
                      </>
                    ) : (
                      <>
                        <ScanLine className="h-5 w-5" />
                        Phân tích ngay
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Cột phải: Kết quả chẩn đoán */}
          <div className="lg:col-span-7">
            {imageResult ? (
              <DiagnosisResultCard
                result={imageResult}
                onScheduleReminder={onScheduleReminder}
                onSubmitActiveFeedback={onSubmitActiveFeedback}
              />
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <ScanLine className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  {isAnalyzingImg ? 'Đang trích xuất đặc trưng lá...' : 'Sẵn sàng chẩn đoán'}
                </h3>
                <p className="mt-1.5 max-w-md text-sm text-slate-500">
                  {isAnalyzingImg
                    ? 'Hệ thống đang kiểm tra đốm nấm, màu sắc diệp lục và so khớp phác đồ điều trị.'
                    : 'Tải lên một ảnh lá cây (hoặc bấm "Dùng ảnh mẫu") rồi nhấn "Phân tích ngay" để nhận báo cáo chi tiết.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB B: CHẨN ĐOÁN QUA VIDEO                                        */}
      {/* ================================================================= */}
      {activeTab === 'video' && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Trái: Upload + Trình phát Video + Tốc độ lấy mẫu */}
            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">Video vườn cây</h2>
                  {videoUrl && (
                    <button
                      type="button"
                      onClick={() => videoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Đổi video
                    </button>
                  )}
                </div>

                <input
                  ref={videoInputRef}
                  type="file"
                  accept=".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm"
                  onChange={(e) => handleSelectVideoFile(e.target.files?.[0])}
                  className="hidden"
                />

                {!videoUrl ? (
                  <div
                    onClick={() => videoInputRef.current?.click()}
                    className="flex min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-emerald-500 hover:bg-emerald-50/30"
                  >
                    <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                      <Film className="h-7 w-7" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">Chọn video quay tán lá để AI quét</p>
                    <p className="mt-1 text-xs text-slate-500">Hỗ trợ MP4, MOV, WEBM • Quay chậm sát tán lá để đạt kết quả tốt</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-2xl bg-slate-950">
                      <video
                        ref={videoRef}
                        src={videoUrl}
                        controls
                        playsInline
                        onLoadedMetadata={(e) => {
                          if (e.currentTarget.duration && !Number.isNaN(e.currentTarget.duration)) {
                            setVideoDuration(e.currentTarget.duration);
                          }
                        }}
                        className="max-h-[340px] w-full object-contain"
                      />
                    </div>

                    {/* Cấu hình tốc độ lấy mẫu */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <label className="mb-2 block text-xs font-bold text-slate-700">
                        Tốc độ lấy mẫu khung hình
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { val: 0.5, label: '0.5 khung / giây' },
                          { val: 1, label: '1 khung / giây' },
                          { val: 2, label: '2 khung / giây' },
                        ].map((opt) => (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => setVideoFps(opt.val)}
                            className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                              videoFps === opt.val
                                ? 'border-emerald-600 bg-emerald-700 text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAnalyzeVideo}
                      disabled={isAnalyzingVideo}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
                    >
                      {isAnalyzingVideo ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Đang trích xuất & quét khung hình...
                        </>
                      ) : (
                        <>
                          <ScanLine className="h-5 w-5" />
                          Phân tích video ngay
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Phải: Tổng hợp bệnh & Timeline bấm tua tới đúng giây */}
            <div className="lg:col-span-6">
              {videoResult ? (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Kết quả phân tích Video</h3>
                      <p className="text-xs text-slate-500">
                        Quét {videoResult.totalFrames} khung hình ({videoResult.fps} khung/giây) • TB {videoResult.inferenceMs} ms/khung
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Hoàn tất
                    </span>
                  </div>

                  {/* Tổng hợp các bệnh phát hiện trong video */}
                  <div>
                    <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                      Tổng hợp các trạng thái phát hiện
                    </div>
                    <div className="space-y-2">
                      {videoResult.summary.map((item) => {
                        const meta = SEVERITY_META[item.severity] || SEVERITY_META.moderate;
                        return (
                          <div
                            key={item.diseaseId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                              <div>
                                <div className="text-sm font-bold text-slate-900">{item.diseaseName}</div>
                                <div className="text-xs text-slate-500">
                                  Xuất hiện {item.count} mốc • Độ tin cậy TB {item.avgConfidence}%
                                </div>
                              </div>
                            </div>
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                              {item.severityLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Timeline mốc thời gian bấm để tua video */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        Timeline mốc thời gian (bấm để tua video)
                      </span>
                      <span className="text-[11px] text-slate-400">{videoResult.timeline.length} mốc</span>
                    </div>

                    <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
                      {videoResult.timeline.map((point) => {
                        const meta = SEVERITY_META[point.severity] || SEVERITY_META.moderate;
                        const isSelected = activeTimelineId === point.id;
                        return (
                          <button
                            key={point.id}
                            type="button"
                            onClick={() => handleSeekToTimestamp(point)}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/20'
                                : 'border-slate-200 bg-white hover:border-emerald-400 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
                                <Play className="h-3 w-3 fill-current" />
                                {point.timestamp}
                              </span>
                              <span className="truncate text-sm font-semibold text-slate-800">
                                {point.diseaseName}
                              </span>
                            </div>
                            <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}>
                              {point.confidence}%
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <Film className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">Timeline phân tích video</h3>
                  <p className="mt-1.5 max-w-md text-sm text-slate-500">
                    Sau khi tải video và bấm &quot;Phân tích video ngay&quot;, hệ thống sẽ liệt kê từng mốc giây phát hiện bệnh để bạn bấm tua kiểm tra nhanh.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB C: CAMERA TRỰC TIẾP (WEBRTC — TỐI ƯU MOBILE)                  */}
      {/* ================================================================= */}
      {activeTab === 'camera' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              {/* Top Camera Controls */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">Camera quét ngoài vườn</span>
                  {isCameraActive && !frozenPhoto && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                      {facingMode === 'environment' ? 'Camera sau' : 'Camera trước'}
                    </span>
                  )}
                </div>

                {!frozenPhoto && (
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    disabled={!isCameraActive}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    <SwitchCamera className="h-4 w-4" />
                    Lật camera
                  </button>
                )}
              </div>

              {/* Hidden canvas for capturing frames */}
              <canvas ref={camCanvasRef} className="hidden" />

              {/* Error Fallback UI */}
              {cameraError && !frozenPhoto ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <CameraOff className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">Không thể mở Camera trực tiếp</h3>
                  <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
                    {cameraError}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => startCameraStream(facingMode)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Thử mở lại Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => onTabChange('image')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      <ImageIcon className="h-4 w-4" />
                      Chuyển sang Tải ảnh
                    </button>
                    <button
                      type="button"
                      onClick={() => onTabChange('video')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <Film className="h-4 w-4" />
                      Chuyển sang Tải video
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Viewfinder Area */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-950">
                    {frozenPhoto ? (
                      <>
                        <img
                          src={frozenPhoto}
                          alt="Ảnh chụp từ camera"
                          className="h-full w-full object-contain"
                        />
                        {isAnalyzingCamera && (
                          <div className="pointer-events-none absolute inset-0 bg-emerald-950/35">
                            <div className="animate-laser-scan absolute inset-x-0 h-1 bg-emerald-400 shadow-[0_0_18px_4px_rgba(52,211,153,0.9)]" />
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <video
                          ref={camVideoRef}
                          autoPlay
                          playsInline
                          muted
                          className="h-full w-full object-cover"
                        />

                        {isCameraStarting && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 text-white">
                            <Loader2 className="mb-2 h-8 w-8 animate-spin text-emerald-400" />
                            <span className="text-xs font-semibold">Đang kết nối camera...</span>
                          </div>
                        )}

                        {/* Khung ngắm căn giữa (Viewfinder Overlay) */}
                        {isCameraActive && (
                          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
                            <div className="relative h-48 w-48 sm:h-56 sm:w-56">
                              <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-xl border-l-4 border-t-4 border-emerald-400" />
                              <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-xl border-r-4 border-t-4 border-emerald-400" />
                              <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-xl border-b-4 border-l-4 border-emerald-400" />
                              <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-xl border-b-4 border-r-4 border-emerald-400" />
                            </div>
                            <span className="mt-3 rounded-full bg-slate-950/70 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
                              Đặt lá cây vào chính giữa khung ngắm
                            </span>
                          </div>
                        )}

                        {/* Live Scan Overlay Badge (cập nhật mỗi 2.5 giây) */}
                        {liveScanEnabled && isCameraActive && (
                          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2 rounded-xl bg-slate-950/80 px-3.5 py-2.5 text-white backdrop-blur">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
                                <Radio className="h-3.5 w-3.5 animate-pulse" />
                                LIVE SCAN (2.5s/lần)
                                {isLiveScanningFrame && <Loader2 className="h-3 w-3 animate-spin" />}
                              </div>
                              {liveOverlayResult ? (
                                <div className="mt-0.5 truncate text-sm font-bold">
                                  {liveOverlayResult.diseaseName} ({liveOverlayResult.confidence}%)
                                </div>
                              ) : (
                                <div className="mt-0.5 text-xs text-slate-300">Đang lấy mẫu khung hình đầu tiên...</div>
                              )}
                            </div>

                            {liveOverlayResult && (
                              <button
                                type="button"
                                onClick={handleSaveLiveOverlayResult}
                                className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                              >
                                Xem & Lưu
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Camera Mode Controls */}
                  {!frozenPhoto ? (
                    <div className="space-y-3">
                      {/* Toggle Live Scan */}
                      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <div>
                          <div className="text-sm font-bold text-slate-800">Quét tự động (Live Scan)</div>
                          <div className="text-xs text-slate-500">
                            Tự động chụp & cập nhật nhãn bệnh trên khung ngắm mỗi 2.5 giây
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={liveScanEnabled}
                          disabled={!isCameraActive}
                          onClick={() => setLiveScanEnabled((v) => !v)}
                          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition disabled:opacity-40 ${
                            liveScanEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                              liveScanEnabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Nút Chụp & Phân tích */}
                      <button
                        type="button"
                        onClick={handleCaptureAndAnalyze}
                        disabled={!isCameraActive}
                        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-50"
                      >
                        <Camera className="h-5 w-5" />
                        Chụp & Phân tích ngay
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRetakeCamera}
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Mở lại Camera để chụp tiếp
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Cột phải: Kết quả chụp Camera */}
          <div className="lg:col-span-6">
            {cameraResult ? (
              <DiagnosisResultCard
                result={cameraResult}
                onScheduleReminder={onScheduleReminder}
                onSubmitActiveFeedback={onSubmitActiveFeedback}
              />
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-800">Kết quả quét Camera</h3>
                <p className="mt-1.5 max-w-md text-sm text-slate-500">
                  Bấm <strong>Chụp & Phân tích ngay</strong> để đóng băng khung hình và nhận phác đồ điều trị chi tiết, hoặc bật <strong>Live Scan</strong> để rà nhanh nhiều cây ngoài vườn.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
