import assert from 'node:assert/strict';
import { kiemTraGoiSaoLuu, taoGoiSaoLuu } from '../scr/sao-luu.mjs';

const duLieuMau = {
  users: [{ uid: 'admin1', role: 'admin' }, { uid: 'sv01', role: 'student' }],
  surveys: [{ id: 'ks-01', title: 'Khảo sát chất lượng môn học', status: 'open' }],
  questions: [{ id: 'q1', surveyId: 'ks-01', text: 'Mức độ hài lòng?' }],
  responses: [{ id: 'ks-01_sv01', surveyId: 'ks-01', uid: 'sv01', answers: { q1: 'Hài lòng' } }],
};

// 1. Tạo gói sao lưu hợp lệ và kiểm tra khôi phục
const goi = taoGoiSaoLuu(duLieuMau, '2026-12-27T12:00:00.000Z');
const ketQua = kiemTraGoiSaoLuu(JSON.parse(JSON.stringify(goi)));
assert.equal(ketQua.hopLe, true);
assert.deepEqual(ketQua.thongKe, { users: 2, surveys: 1, questions: 1, responses: 1 });

// 2. Chặn gói thiếu collection bắt buộc
const thieuBang = kiemTraGoiSaoLuu({ collections: { users: [], surveys: [] } });
assert.equal(thieuBang.hopLe, false);
assert.ok(thieuBang.loi.some(msg => msg.includes('questions')));

// 3. Chặn phản hồi tham chiếu đợt khảo sát không tồn tại
const phanHoiMoCoi = kiemTraGoiSaoLuu({
  collections: {
    ...duLieuMau,
    responses: [{ id: 'ks-99_sv01', surveyId: 'ks-99', uid: 'sv01' }],
  },
});
assert.equal(phanHoiMoCoi.hopLe, false);
assert.ok(phanHoiMoCoi.loi.some(msg => msg.includes('không tồn tại')));

console.log('Kiểm tra đóng gói và toàn vẹn dữ liệu sao lưu/phục hồi JSON: PASS (3/3).');
