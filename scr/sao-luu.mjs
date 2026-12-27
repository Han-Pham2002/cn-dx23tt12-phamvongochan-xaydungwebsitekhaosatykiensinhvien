// Đóng gói và kiểm tra tính toàn vẹn dữ liệu sao lưu/phục hồi JSON của hệ thống khảo sát.
const CAC_BANG_BAT_BUOC = ['users', 'surveys', 'questions', 'responses'];

export function taoGoiSaoLuu(duLieu, thoiDiem = new Date().toISOString()) {
  const kiemTra = kiemTraGoiSaoLuu({ version: 1, exportedAt: thoiDiem, collections: duLieu });
  if (!kiemTra.hopLe) {
    throw new Error(kiemTra.loi.join(' '));
  }

  return {
    version: 1,
    exportedAt: thoiDiem,
    collections: {
      users: structuredClone(duLieu.users),
      surveys: structuredClone(duLieu.surveys),
      questions: structuredClone(duLieu.questions),
      responses: structuredClone(duLieu.responses),
    },
  };
}

export function kiemTraGoiSaoLuu(goi) {
  const loi = [];
  if (!goi || typeof goi !== 'object' || !goi.collections || typeof goi.collections !== 'object') {
    return { hopLe: false, loi: ['Thiếu đối tượng collections trong tệp sao lưu.'], thongKe: null };
  }

  for (const tenBang of CAC_BANG_BAT_BUOC) {
    if (!Array.isArray(goi.collections[tenBang])) {
      loi.push(`Bảng "${tenBang}" phải là danh sách hợp lệ.`);
    }
  }
  if (loi.length > 0) {
    return { hopLe: false, loi, thongKe: null };
  }

  const tapKhaoSat = new Set(goi.collections.surveys.map(s => s?.id).filter(Boolean));
  for (const phanHoi of goi.collections.responses) {
    if (!phanHoi?.surveyId || !tapKhaoSat.has(phanHoi.surveyId)) {
      loi.push(`Phản hồi "${phanHoi?.id ?? '?'}" tham chiếu đợt khảo sát không tồn tại.`);
    }
  }

  const thongKe = Object.fromEntries(
    CAC_BANG_BAT_BUOC.map(tenBang => [tenBang, goi.collections[tenBang].length])
  );

  return { hopLe: loi.length === 0, loi, thongKe };
}
