import assert from 'node:assert/strict';
import { tongHopLuaChon } from '../scr/ket-qua.mjs';

const khungGio = ['Sáng', 'Chiều', 'Tối'];
const phanHoi = ['Chiều', 'Sáng', null, 'Chiều', 'Khác'];
const ketQua = tongHopLuaChon(khungGio, phanHoi);

assert.deepEqual(ketQua, [
  { ma: 'Sáng', luotChon: 1, phanTram: 33.3 },
  { ma: 'Chiều', luotChon: 2, phanTram: 66.7 },
  { ma: 'Tối', luotChon: 0, phanTram: 0 },
]);
assert.ok(tongHopLuaChon(khungGio, []).every(dong => dong.phanTram === 0));
assert.throws(() => tongHopLuaChon(['Sáng', 'Sáng'], []), /trùng/);

console.log('Bạn muốn tham gia buổi tư vấn học tập vào lúc nào?');
console.table(ketQua);
