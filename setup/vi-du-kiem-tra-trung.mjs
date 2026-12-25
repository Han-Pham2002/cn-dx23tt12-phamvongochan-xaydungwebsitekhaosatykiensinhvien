import assert from 'node:assert/strict';
import { kiemTraHopLePhanHoi, taoMaPhanHoi } from '../scr/kiem-tra-trung.mjs';

const daNop = new Set(['ks-hk1_sv01']);

// 1. Tạo khóa định danh phản hồi
assert.equal(taoMaPhanHoi('ks-hk1', 'sv02'), 'ks-hk1_sv02');
assert.throws(() => taoMaPhanHoi('', 'sv02'), /Thiếu/);

// 2. Sinh viên mới trả lời đủ câu bắt buộc -> hợp lệ
const lanDau = kiemTraHopLePhanHoi({
  maKhaoSat: 'ks-hk1',
  maSinhVien: 'sv02',
  cauHoiBatBuoc: ['q1', 'q2'],
  cauTraLoi: { q1: 'Rất hài lòng', q2: ['Thư viện', 'Phòng máy'] },
  danhSachDaNop: daNop,
});
assert.equal(lanDau.hopLe, true);
assert.equal(lanDau.maPhanHoi, 'ks-hk1_sv02');

// 3. Sinh viên đã nộp trước đó -> bị chặn gửi trùng
const guiTrung = kiemTraHopLePhanHoi({
  maKhaoSat: 'ks-hk1',
  maSinhVien: 'sv01',
  cauHoiBatBuoc: ['q1'],
  cauTraLoi: { q1: 'Hài lòng' },
  danhSachDaNop: daNop,
});
assert.equal(guiTrung.hopLe, false);
assert.match(guiTrung.lyDo, /đã hoàn thành/i);

// 4. Thiếu câu hỏi bắt buộc -> báo lỗi rõ câu bị thiếu
const thieuCau = kiemTraHopLePhanHoi({
  maKhaoSat: 'ks-hk1',
  maSinhVien: 'sv03',
  cauHoiBatBuoc: ['q1', 'q2'],
  cauTraLoi: { q1: 'Hài lòng', q2: [] },
  danhSachDaNop: daNop,
});
assert.equal(thieuCau.hopLe, false);
assert.deepEqual(thieuCau.thieuCauHoi, ['q2']);

console.log('Kiểm tra khóa định danh và chống gửi trùng khảo sát: PASS (4/4).');
