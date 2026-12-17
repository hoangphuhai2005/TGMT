import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ScanLine,
  Search,
  ShieldCheck,
  Stethoscope,
  X,
} from 'lucide-react';
import { CROP_CATEGORIES, DISEASES, SEVERITY_META } from '../data/diseasesData';

export default function LibraryPage({ initialSearch = '', onQuickDiagnose }) {
  const [search, setSearch] = useState(initialSearch);
  const [selectedCrop, setSelectedCrop] = useState('Tất cả');
  const [activeDisease, setActiveDisease] = useState(null);

  useEffect(() => {
    if (initialSearch) setSearch(initialSearch);
  }, [initialSearch]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DISEASES.filter((d) => {
      const matchCrop = selectedCrop === 'Tất cả' || d.crop === selectedCrop;
      const matchQuery =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.scientificName.toLowerCase().includes(q) ||
        d.crop.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q);
      return matchCrop && matchQuery;
    });
  }, [search, selectedCrop]);

  return (
    <div className="space-y-5">
      {/* Tìm kiếm & Lọc theo loại cây */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm tên bệnh, triệu chứng hoặc tên khoa học..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Loại cây trồng:</span>
          {CROP_CATEGORIES.map((crop) => (
            <button
              key={crop}
              type="button"
              onClick={() => setSelectedCrop(crop)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCrop === crop
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {crop}
            </button>
          ))}
        </div>
      </div>

      {/* Grid các bệnh cây */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <BookOpen className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-600">Không tìm thấy bệnh phù hợp với từ khóa của bạn.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((disease) => {
            const meta = SEVERITY_META[disease.severity] || SEVERITY_META.moderate;
            return (
              <button
                key={disease.id}
                type="button"
                onClick={() => setActiveDisease(disease)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
              >
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={disease.image}
                    alt={disease.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span
                    className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-sm ${meta.badgeClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                    {disease.severityLabel}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                    {disease.crop}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-slate-900 group-hover:text-emerald-700">
                    {disease.name}
                  </h3>
                  <p className="text-xs italic text-slate-500">{disease.scientificName}</p>
                  <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600">
                    {disease.summary}
                  </p>
                  <div className="mt-3 pt-2 text-xs font-bold text-emerald-700">
                    Xem phác đồ chi tiết →
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Modal chi tiết triệu chứng & phác đồ điều trị */}
      {activeDisease && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setActiveDisease(null)}
          />

          <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">{activeDisease.name}</h3>
                <p className="text-xs italic text-slate-500">
                  {activeDisease.scientificName} • Cây trồng: {activeDisease.crop}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveDisease(null)}
                aria-label="Đóng"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <img
                src={activeDisease.image}
                alt={activeDisease.name}
                className="h-52 w-full rounded-2xl border border-slate-200 object-cover"
              />

              <p className="text-sm leading-relaxed text-slate-700">{activeDisease.summary}</p>

              {/* Triệu chứng */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Stethoscope className="h-4 w-4 text-emerald-700" />
                  Triệu chứng nhận biết
                </div>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {activeDisease.symptoms.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Nguyên nhân */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-900">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  Nguyên nhân & Điều kiện phát sinh
                </div>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {activeDisease.causes.map((c, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Phác đồ xử lý & phòng ngừa */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-bold text-emerald-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  Phác đồ điều trị & Phòng ngừa
                </div>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {activeDisease.treatment.map((t, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 border-t border-emerald-200/80 pt-3">
                  <div className="mb-1 text-xs font-bold uppercase tracking-wide text-emerald-800">
                    Biện pháp phòng ngừa
                  </div>
                  <ul className="space-y-1 text-sm text-slate-700">
                    {activeDisease.prevention.map((p, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveDisease(null);
                  onQuickDiagnose('image');
                }}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"
              >
                <ScanLine className="h-4 w-4" />
                Chẩn đoán ngay với ảnh lá của bạn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
