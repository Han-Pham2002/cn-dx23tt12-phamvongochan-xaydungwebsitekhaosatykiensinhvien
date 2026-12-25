// Chuẩn hóa khóa định danh phản hồi theo cặp (surveyId, uid) để đảm bảo mỗi tài khoản chỉ gửi 1 lần.
export function taoMaPhanHoi(maKhaoSat, maSinhVien) {
  const khaoSat = String(maKhaoSat ?? '').trim();
  const sinhVien = String(maSinhVien ?? '').trim();
  if (!khaoSat || !sinhVien) {
    throw new Error('Thiếu mã khảo sát hoặc mã sinh viên.');
  }
  return `${khaoSat}_${sinhVien}`;
}

export function kiemTraHopLePhanHoi({
  maKhaoSat,
  maSinhVien,
  cauHoiBatBuoc = [],
  cauTraLoi = {},
  danhSachDaNop = [],
}) {
  const maPhanHoi = taoMaPhanHoi(maKhaoSat, maSinhVien);
  const tapDaNop = danhSachDaNop instanceof Set ? danhSachDaNop : new Set(danhSachDaNop);

  if (tapDaNop.has(maPhanHoi)) {
    return {
      hopLe: false,
      maPhanHoi,
      lyDo: 'Tài khoản này đã hoàn thành đợt khảo sát trước đó.',
    };
  }

  const thieuCauHoi = [];
  for (const maCau of cauHoiBatBuoc) {
    const giaTri = cauTraLoi[maCau];
    const chuaTraLoi =
      giaTri === undefined ||
      giaTri === null ||
      (typeof giaTri === 'string' && giaTri.trim() === '') ||
      (Array.isArray(giaTri) && giaTri.length === 0);
    if (chuaTraLoi) {
      thieuCauHoi.push(maCau);
    }
  }

  if (thieuCauHoi.length > 0) {
    return {
      hopLe: false,
      maPhanHoi,
      lyDo: `Chưa trả lời đủ câu hỏi bắt buộc: ${thieuCauHoi.join(', ')}.`,
      thieuCauHoi,
    };
  }

  return { hopLe: true, maPhanHoi, lyDo: '' };
}
