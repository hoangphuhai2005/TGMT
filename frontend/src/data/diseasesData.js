// Tạo ảnh minh họa SVG dạng Data URI để giao diện luôn sắc nét, tải tức thì và không bao giờ lỗi ảnh offline
function createLeafIllustration({ bgFrom, bgTo, leafFill, veinStroke, spots = [], badgeText }) {
  const spotsMarkup = spots
    .map(
      (s) =>
        `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="${s.fill}" opacity="${s.opacity ?? 0.85}" />`
    )
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="400" height="260">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bgFrom}" />
          <stop offset="100%" stop-color="${bgTo}" />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill="url(#bg)" rx="16" />
      <g transform="translate(200, 132) rotate(-14)">
        <path d="M0,-88 C62,-74 88,-16 74,48 C62,88 22,102 0,104 C-22,102 -62,88 -74,48 C-88,-16 -62,-74 0,-88 Z" fill="${leafFill}" />
        <path d="M0,-82 L0,108" stroke="${veinStroke}" stroke-width="4" stroke-linecap="round" fill="none" />
        <path d="M0,-35 L38,-14 M0,-5 L48,18 M0,28 L38,52 M0,-35 L-38,-14 M0,-5 L-48,18 M0,28 L-38,52" stroke="${veinStroke}" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.7" />
        ${spotsMarkup}
      </g>
      <rect x="16" y="16" width="136" height="28" rx="14" fill="rgba(15,23,42,0.58)" />
      <text x="84" y="34" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="600" fill="#ffffff" text-anchor="middle">${badgeText}</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const CROP_CATEGORIES = ['Tất cả', 'Cà chua', 'Ngô', 'Lúa', 'Bầu bí', 'Ớt'];

export const SEVERITY_META = {
  healthy: {
    label: 'Khỏe mạnh',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
    barClass: 'bg-emerald-600',
    chartColor: '#059669',
  },
  moderate: {
    label: 'Cảnh báo nhẹ',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
    barClass: 'bg-amber-500',
    chartColor: '#D97706',
  },
  severe: {
    label: 'Nghiêm trọng',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-600',
    barClass: 'bg-rose-600',
    chartColor: '#E11D48',
  },
};

export const DISEASES = [
  {
    id: 'tomato-late-blight',
    name: 'Bệnh mốc sương cà chua',
    scientificName: 'Phytophthora infestans',
    crop: 'Cà chua',
    severity: 'severe',
    severityLabel: 'Nghiêm trọng',
    summary: 'Bệnh nấm nguy hiểm lây lan cực nhanh khi ẩm độ cao, có thể làm lụi toàn bộ vườn trong vài ngày.',
    symptoms: [
      'Xuất hiện vết đốm lớn màu xanh xám, sũng nước ở mép hoặc đầu chóp lá.',
      'Vết bệnh nhanh chóng chuyển nâu đen và lan rộng khắp phiến lá.',
      'Mặt dưới lá vào sáng sớm ẩm ướt có lớp nấm mốc trắng mịn quanh viền vết bệnh.',
    ],
    causes: [
      'Do nấm giả Phytophthora infestans phát triển mạnh ở nhiệt độ 18–24°C và độ ẩm trên 85%.',
      'Bào tử lây lan nhanh qua gió, mưa tạt và tưới phun mưa vào chiều tối.',
    ],
    treatment: [
      'Cắt bỏ và tiêu hủy ngay các lá, cành bị bệnh nặng (không vứt lại dưới luống).',
      'Phun luân phiên thuốc trừ nấm đặc trị chứa hoạt chất Metalaxyl + Mancozeb, Cymoxanil hoặc Dimethomorph.',
      'Ngưng tưới nước lên tán lá, tăng thông thoáng và thoát nước tốt quanh gốc.',
    ],
    prevention: [
      'Trồng mật độ hợp lý, tỉa bỏ lá già sát gốc và lên luống cao thoát nước.',
      'Phun phòng thuốc gốc đồng hoặc chế phẩm sinh học Trichoderma trước mùa mưa ẩm.',
    ],
    image: createLeafIllustration({
      bgFrom: '#FFF1F2',
      bgTo: '#FFE4E6',
      leafFill: '#4D7C0F',
      veinStroke: '#BEF264',
      badgeText: 'Cà chua • Mốc sương',
      spots: [
        { cx: -28, cy: -16, r: 22, fill: '#3F2E26', opacity: 0.9 },
        { cx: 24, cy: 26, r: 26, fill: '#292524', opacity: 0.85 },
        { cx: 22, cy: 26, r: 30, fill: '#E7E5E4', opacity: 0.25 },
      ],
    }),
  },
  {
    id: 'tomato-early-blight',
    name: 'Bệnh đốm lá sớm cà chua',
    scientificName: 'Alternaria solani',
    crop: 'Cà chua',
    severity: 'moderate',
    severityLabel: 'Cảnh báo nhẹ',
    summary: 'Bệnh phổ biến gây các đốm tròn nâu có vòng đồng tâm như mắt cua, thường khởi phát từ lá già dưới gốc.',
    symptoms: [
      'Đốm tròn màu nâu sẫm có nhiều vòng tròn đồng tâm đặc trưng ở giữa vết bệnh.',
      'Xung quanh đốm bệnh thường có quầng vàng nhạt lan dần ra ngoài.',
      'Lá bệnh nặng bị vàng úa, khô giòn và rụng sớm từ tầng gốc lên trên.',
    ],
    causes: [
      'Do nấm Alternaria solani tồn lưu trên tàn dư cây bệnh và trong đất trồng.',
      'Phát triển thuận lợi khi thời tiết nóng ẩm xen kẽ mưa rào và cây thiếu dinh dưỡng Kali.',
    ],
    treatment: [
      'Tỉa gọn toàn bộ lá già bị nhiễm bệnh ở tầng dưới để tạo độ thông thoáng.',
      'Sử dụng thuốc gốc đồng, Azoxystrobin hoặc Chlorothalonil phun đều hai mặt lá.',
      'Bổ sung phân bón cân đối NPK giàu Kali và Canxi để tăng sức đề kháng cho cây.',
    ],
    prevention: [
      'Che phủ luống bằng màng phủ nông nghiệp để hạn chế đất bắn lên lá khi mưa.',
      'Luân canh với cây họ đậu hoặc ngô tối thiểu 2 vụ để cắt nguồn nấm trong đất.',
    ],
    image: createLeafIllustration({
      bgFrom: '#FFFBEB',
      bgTo: '#FEF3C7',
      leafFill: '#65A30D',
      veinStroke: '#D9F99D',
      badgeText: 'Cà chua • Đốm sớm',
      spots: [
        { cx: -22, cy: 8, r: 15, fill: '#FACC15', opacity: 0.7 },
        { cx: -22, cy: 8, r: 10, fill: '#78350F', opacity: 0.95 },
        { cx: 26, cy: -18, r: 13, fill: '#FACC15', opacity: 0.7 },
        { cx: 26, cy: -18, r: 8, fill: '#78350F', opacity: 0.95 },
        { cx: 14, cy: 42, r: 11, fill: '#92400E', opacity: 0.9 },
      ],
    }),
  },
  {
    id: 'corn-common-rust',
    name: 'Bệnh gỉ sắt ngô',
    scientificName: 'Puccinia sorghi',
    crop: 'Ngô',
    severity: 'moderate',
    severityLabel: 'Cảnh báo nhẹ',
    summary: 'Nấm tạo các ổ bào tử nổi màu nâu đỏ giống lớp gỉ sắt trên cả hai mặt lá ngô, làm giảm khả năng quang hợp.',
    symptoms: [
      'Xuất hiện nhiều chấm nhỏ hình bầu dục màu nâu đỏ rải rác dọc theo gân lá.',
      'Các ổ bào tử nhô lên khỏi biểu bì lá, khi chạm tay vào có lớp bụi phấn màu nâu gạch.',
      'Lá nhiễm nặng chuyển vàng khô sớm, bắp nhỏ và hạt lép.',
    ],
    causes: [
      'Do nấm Puccinia sorghi lây lan qua gió ở nhiệt độ mát 16–25°C và sương đêm nhiều.',
      'Ruộng ngô bón thừa đạm, trồng quá dày tạo tiểu khí hậu ẩm ướt.',
    ],
    treatment: [
      'Phun thuốc trừ nấm nhóm Triazole (Propiconazole, Difenoconazole) hoặc Strobilurin khi bệnh mới chớm 5–10% diện tích lá.',
      'Ngưng bón thúc đạm khi bệnh đang bùng phát, bổ sung phân bón lá chứa Kali.',
    ],
    prevention: [
      'Chọn giống ngô lai có khả năng kháng bệnh gỉ sắt tốt.',
      'Vệ sinh đồng ruộng, thu gom thân lá vụ trước và gieo trồng đúng mật độ khuyến cáo.',
    ],
    image: createLeafIllustration({
      bgFrom: '#FEF3C7',
      bgTo: '#FFEDD5',
      leafFill: '#15803D',
      veinStroke: '#86EFAC',
      badgeText: 'Ngô • Gỉ sắt',
      spots: [
        { cx: -26, cy: -28, r: 6, fill: '#B45309' },
        { cx: -12, cy: -6, r: 7, fill: '#9A3412' },
        { cx: 24, cy: -12, r: 6, fill: '#B45309' },
        { cx: 16, cy: 18, r: 7, fill: '#9A3412' },
        { cx: -22, cy: 34, r: 6, fill: '#B45309' },
        { cx: 28, cy: 42, r: 5, fill: '#9A3412' },
      ],
    }),
  },
  {
    id: 'rice-bacterial-blight',
    name: 'Bệnh cháy bìa lá lúa',
    scientificName: 'Xanthomonas oryzae pv. oryzae',
    crop: 'Lúa',
    severity: 'severe',
    severityLabel: 'Nghiêm trọng',
    summary: 'Bệnh vi khuẩn nguy hiểm làm lá lúa khô cháy dọc theo hai mép từ chóp xuống, gây thất thu năng suất lớn.',
    symptoms: [
      'Vết bệnh bắt đầu từ mép hoặc chóp lá, ban đầu sũng nước xanh đậm rồi chuyển vàng cam và xám trắng.',
      'Đường ranh giới giữa mô bệnh và mô xanh gợn sóng rất rõ nét.',
      'Sáng sớm khi trời ẩm có thể thấy giọt dịch vi khuẩn màu vàng đục rỉ ra trên vết bệnh.',
    ],
    causes: [
      'Do vi khuẩn Xanthomonas oryzae xâm nhập qua thủy khổng và vết xước lá sau mưa bão.',
      'Ruộng ngập sâu kéo dài, bón thừa phân đạm vào giai đoạn làm đòng.',
    ],
    treatment: [
      'Rút bớt nước trong ruộng để giữ mặt đất ẩm nhẹ, tuyệt đối không bón thêm đạm và không phun phân bón lá.',
      'Phun thuốc đặc trị vi khuẩn (Oxolinic acid, Kasugamycin, hoặc thuốc gốc đồng nano) sớm khi vết bệnh mới xuất hiện.',
    ],
    prevention: [
      'Sạ thưa hợp lý, áp dụng quy trình "3 giảm 3 tăng" và bón cân đối NPK.',
      'Không lấy giống từ ruộng vụ trước đã nhiễm bệnh cháy bìa lá.',
    ],
    image: createLeafIllustration({
      bgFrom: '#FFE4E6',
      bgTo: '#FEF3C7',
      leafFill: '#16A34A',
      veinStroke: '#BBF7D0',
      badgeText: 'Lúa • Cháy bìa lá',
      spots: [
        { cx: 52, cy: -16, r: 22, fill: '#F59E0B', opacity: 0.9 },
        { cx: 58, cy: 22, r: 20, fill: '#D97706', opacity: 0.9 },
        { cx: -50, cy: -34, r: 18, fill: '#EAB308', opacity: 0.85 },
      ],
    }),
  },
  {
    id: 'cucurbit-powdery-mildew',
    name: 'Bệnh phấn trắng bầu bí',
    scientificName: 'Podosphaera xanthii',
    crop: 'Bầu bí',
    severity: 'moderate',
    severityLabel: 'Cảnh báo nhẹ',
    summary: 'Lớp nấm trắng như bột phủ trên bề mặt lá dưa leo, bầu, bí làm lá xoăn khô và suy yếu nhanh.',
    symptoms: [
      'Xuất hiện các đốm bột màu trắng xám tròn nhỏ ở cả mặt trên và mặt dưới lá.',
      'Các đốm bột liên kết lại phủ kín phiến lá như rắc bột phấn.',
      'Lá chuyển vàng nâu, giòn rụng khiến quả nhỏ và giảm độ ngọt.',
    ],
    causes: [
      'Nấm Podosphaera xanthii phát triển mạnh trong điều kiện ngày khô ấm, đêm ẩm sương và tán cây rậm rạp thiếu nắng.',
    ],
    treatment: [
      'Tỉa bỏ các lá già bị phủ phấn dày để tăng ánh sáng chiếu vào giàn.',
      'Phun thuốc chứa hoạt chất Lưu huỳnh (Sulfur), Hexaconazole hoặc dầu khoáng sinh học vào chiều mát.',
    ],
    prevention: [
      'Bố trí giàn leo thông thoáng, tránh trồng quá dày thiếu ánh sáng.',
      'Thăm vườn thường xuyên ở mặt dưới lá già để phát hiện sớm đốm phấn đầu tiên.',
    ],
    image: createLeafIllustration({
      bgFrom: '#F0F9FF',
      bgTo: '#E0F2FE',
      leafFill: '#15803D',
      veinStroke: '#86EFAC',
      badgeText: 'Bầu bí • Phấn trắng',
      spots: [
        { cx: -20, cy: -12, r: 20, fill: '#F8FAFC', opacity: 0.85 },
        { cx: 22, cy: 16, r: 24, fill: '#F1F5F9', opacity: 0.85 },
        { cx: -10, cy: 40, r: 16, fill: '#FFFFFF', opacity: 0.8 },
      ],
    }),
  },
  {
    id: 'tomato-yellow-curl',
    name: 'Bệnh xoăn vàng lá cà chua',
    scientificName: 'Tomato yellow leaf curl virus',
    crop: 'Cà chua',
    severity: 'severe',
    severityLabel: 'Nghiêm trọng',
    summary: 'Bệnh do virus truyền qua bọ phấn trắng làm đọt non xoăn rúm, viền lá vàng rực và cây còi cọc không đậu quả.',
    symptoms: [
      'Lá non nhỏ lại, cuốn cong lên trên hình lòng thuyền và nhăn nheo rõ rệt.',
      'Viền lá chuyển màu vàng tươi trong khi gân lá vẫn còn xanh nhạt.',
      'Cây chùn đọt, hoa rụng hàng loạt và hầu như không kết trái.',
    ],
    causes: [
      'Do virus TYLCV gây ra và lây truyền trực tiếp qua chích hút của bọ phấn trắng (Bemisia tabaci).',
    ],
    treatment: [
      'Chưa có thuốc hóa học chữa khỏi virus: cần nhổ bỏ và tiêu hủy ngay cây bệnh nặng để tránh lây cả vườn.',
      'Phun kiểm soát triệt để bọ phấn trắng bằng hoạt chất Dinotefuran, Pymetrozine hoặc dầu Neem sinh học.',
    ],
    prevention: [
      'Treo bẫy dính màu vàng xung quanh vườn để bắt bọ phấn trắng trưởng thành.',
      'Sử dụng giống kháng TYLCV và lưới chắn côn trùng ở vườn ươm cây con.',
    ],
    image: createLeafIllustration({
      bgFrom: '#FEFCE8',
      bgTo: '#FEE2E2',
      leafFill: '#CA8A04',
      veinStroke: '#FEF08A',
      badgeText: 'Cà chua • Xoăn vàng',
      spots: [
        { cx: -32, cy: -22, r: 18, fill: '#FDE047', opacity: 0.75 },
        { cx: 30, cy: 20, r: 20, fill: '#FACC15', opacity: 0.75 },
      ],
    }),
  },
  {
    id: 'chili-anthracnose',
    name: 'Bệnh thán thư lá ớt',
    scientificName: 'Colletotrichum capsici',
    crop: 'Ớt',
    severity: 'moderate',
    severityLabel: 'Cảnh báo nhẹ',
    summary: 'Nấm gây đốm lõm màu nâu xám viền đậm trên lá và trái ớt, làm rụng lá và thối trái hàng loạt vào mùa mưa.',
    symptoms: [
      'Đốm tròn màu xám trắng ở tâm, viền ngoài nâu sẫm rõ rệt trên phiến lá.',
      'Tâm vết bệnh có các chấm đen nhỏ xếp thành vòng tròn đồng tâm.',
      'Bệnh lây sang trái tạo vết lõm thối mềm, làm mất giá trị thương phẩm.',
    ],
    causes: [
      'Do nấm Colletotrichum spp. phát tán mạnh qua giọt nước mưa và tàn dư cây nhiễm bệnh.',
    ],
    treatment: [
      'Thu gom lá và trái bị bệnh đem tiêu hủy xa khu vực trồng.',
      'Phun thuốc trừ nấm chứa Azoxystrobin, Propineb hoặc Prochloraz theo đúng liều lượng khuyến cáo.',
    ],
    prevention: [
      'Xử lý hạt giống trước khi gieo và không tưới đẫm vào buổi tối.',
      'Đảm bảo vườn thoát nước nhanh sau mưa lớn.',
    ],
    image: createLeafIllustration({
      bgFrom: '#FFF7ED',
      bgTo: '#FFEDD5',
      leafFill: '#16A34A',
      veinStroke: '#86EFAC',
      badgeText: 'Ớt • Thán thư',
      spots: [
        { cx: -18, cy: -6, r: 14, fill: '#57534E', opacity: 0.9 },
        { cx: -18, cy: -6, r: 7, fill: '#D6D3D1', opacity: 0.9 },
        { cx: 24, cy: 28, r: 12, fill: '#44403C', opacity: 0.9 },
      ],
    }),
  },
  {
    id: 'healthy-leaf',
    name: 'Lá khỏe mạnh',
    scientificName: 'Healthy Foliage',
    crop: 'Cà chua',
    severity: 'healthy',
    severityLabel: 'Khỏe mạnh',
    summary: 'Phiến lá xanh tươi đồng đều, không có dấu hiệu đốm nấm, vi khuẩn, côn trùng chích hút hay biến dạng do virus.',
    symptoms: [
      'Màu xanh diệp lục đồng đều trên toàn bộ phiến lá và gân lá.',
      'Bề mặt lá khô ráo, phẳng phiu, không có vết chấm nâu, lớp phấn trắng hoặc quầng vàng.',
      'Đọt non phát triển khỏe và cân đối.',
    ],
    causes: [
      'Chế độ dinh dưỡng, ánh sáng, độ ẩm và vệ sinh đồng ruộng đang được duy trì rất tốt.',
    ],
    treatment: [
      'Không cần phun thuốc bảo vệ thực vật.',
      'Tiếp tục theo dõi định kỳ 5–7 ngày/lần, đặc biệt trước và sau các đợt mưa ẩm.',
    ],
    prevention: [
      'Duy trì tưới gốc vào buổi sáng, bón phân hữu cơ kết hợp vi sinh để giữ nền đất khỏe.',
      'Kiểm tra mặt dưới lá định kỳ để phát hiện sớm sâu bệnh ngay từ giai đoạn đầu.',
    ],
    image: createLeafIllustration({
      bgFrom: '#ECFDF5',
      bgTo: '#D1FAE5',
      leafFill: '#15803D',
      veinStroke: '#86EFAC',
      badgeText: 'Khỏe mạnh • An toàn',
      spots: [],
    }),
  },
];

export const DISEASE_MAP = Object.fromEntries(DISEASES.map((d) => [d.id, d]));

export const INITIAL_HISTORY = [
  {
    id: 'hist-seed-1',
    diseaseId: 'tomato-early-blight',
    diseaseName: 'Bệnh đốm lá sớm cà chua',
    scientificName: 'Alternaria solani',
    crop: 'Cà chua',
    severity: 'moderate',
    severityLabel: 'Cảnh báo nhẹ',
    confidence: 94.6,
    source: 'Ảnh',
    inferenceMs: 142,
    thumbnail: DISEASE_MAP['tomato-early-blight'].image,
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    notes: 'Phát hiện ở luống cà chua số 2, đã tỉa lá gốc và phun thuốc gốc đồng.',
    feedback: { isCorrect: true, correctedDisease: '' },
  },
  {
    id: 'hist-seed-2',
    diseaseId: 'healthy-leaf',
    diseaseName: 'Lá khỏe mạnh',
    scientificName: 'Healthy Foliage',
    crop: 'Cà chua',
    severity: 'healthy',
    severityLabel: 'Khỏe mạnh',
    confidence: 98.2,
    source: 'Camera',
    inferenceMs: 118,
    thumbnail: DISEASE_MAP['healthy-leaf'].image,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    notes: 'Kiểm tra khu nhà màng A sau 1 tuần bón phân hữu cơ.',
    feedback: { isCorrect: true, correctedDisease: '' },
  },
  {
    id: 'hist-seed-3',
    diseaseId: 'tomato-late-blight',
    diseaseName: 'Bệnh mốc sương cà chua',
    scientificName: 'Phytophthora infestans',
    crop: 'Cà chua',
    severity: 'severe',
    severityLabel: 'Nghiêm trọng',
    confidence: 91.4,
    source: 'Video',
    inferenceMs: 215,
    thumbnail: DISEASE_MAP['tomato-late-blight'].image,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 22).toISOString(),
    notes: 'Quét video 15 giây dọc luống gần mương nước, cần cách ly sớm.',
    feedback: { isCorrect: true, correctedDisease: '' },
  },
  {
    id: 'hist-seed-4',
    diseaseId: 'corn-common-rust',
    diseaseName: 'Bệnh gỉ sắt ngô',
    scientificName: 'Puccinia sorghi',
    crop: 'Ngô',
    severity: 'moderate',
    severityLabel: 'Cảnh báo nhẹ',
    confidence: 88.7,
    source: 'Ảnh',
    inferenceMs: 134,
    thumbnail: DISEASE_MAP['corn-common-rust'].image,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 46).toISOString(),
    notes: '',
    feedback: null,
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-seed-1',
    type: 'outbreak',
    typeLabel: 'Cảnh báo dịch bệnh',
    title: 'Độ ẩm cao: Nguy cơ mốc sương tăng mạnh',
    message: 'Dự báo 3 ngày tới có mưa ẩm kéo dài. Hãy kiểm tra tầng lá gốc các luống cà chua và thoát nước kịp thời.',
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    read: false,
  },
  {
    id: 'notif-seed-2',
    type: 'video_done',
    typeLabel: 'Phân tích video xong',
    title: 'Hoàn tất quét video vườn cà chua (15 giây)',
    message: 'Phát hiện 2 mốc có dấu hiệu Bệnh mốc sương (độ tin cậy TB 91.4%). Xem lại chi tiết trong Lịch sử.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    read: false,
  },
  {
    id: 'notif-seed-3',
    type: 'reminder',
    typeLabel: 'Nhắc kiểm tra lại cây',
    title: 'Đến hạn kiểm tra lại luống cà chua số 2',
    message: 'Đã qua 3 ngày kể từ lần xử lý Bệnh đốm lá sớm. Hãy chụp lại lá để theo dõi mức độ phục hồi.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    read: true,
  },
];

export const INITIAL_FEEDBACKS = [
  {
    id: 'fb-seed-1',
    author: 'Nguyễn Minh Quân',
    rating: 5,
    category: 'Độ chính xác AI',
    comment: 'Quét camera ngoài vườn cà chua nhận diện rất nhanh bệnh đốm lá sớm, có hướng dẫn xử lý dễ hiểu.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
  {
    id: 'fb-seed-2',
    author: 'Trần Thị Thu Hà',
    rating: 5,
    category: 'Giao diện',
    comment: 'Màu sắc tương phản tốt, cầm điện thoại ra nắng xem kết quả vẫn rất rõ ràng, không bị chói.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
  },
  {
    id: 'fb-seed-3',
    author: 'Lê Hoàng Nam',
    rating: 4,
    category: 'Tốc độ',
    comment: 'Tính năng quét video có mốc thời gian tua lại từng đoạn bị bệnh cực kỳ tiện, mong bổ sung thêm cây sầu riêng.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
];
