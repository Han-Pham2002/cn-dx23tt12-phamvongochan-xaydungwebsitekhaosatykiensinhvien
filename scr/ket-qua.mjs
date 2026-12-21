// Mỗi phản hồi là mã phương án của một câu hỏi chọn một đáp án.
export function tongHopLuaChon(phuongAn, phanHoi) {
  const soLuot = new Map(phuongAn.map(ma => [ma, 0]));
  if (soLuot.size !== phuongAn.length) {
    throw new Error('Mã phương án bị trùng.');
  }

  let hopLe = 0;
  for (const ma of phanHoi) {
    if (!soLuot.has(ma)) continue;
    soLuot.set(ma, soLuot.get(ma) + 1);
    hopLe++;
  }

  return phuongAn.map(ma => ({
    ma,
    luotChon: soLuot.get(ma),
    phanTram: hopLe ? Math.round(soLuot.get(ma) * 1000 / hopLe) / 10 : 0,
  }));
}
