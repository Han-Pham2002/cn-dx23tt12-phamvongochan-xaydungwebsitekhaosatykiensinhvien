# cn-dx23tt12-phamvongochan-xaydungwebsitekhaosatykiensinhvien
Đồ án chuyên ngành: Xây dựng website khảo sát ý kiến sinh viên. Họ và tên: Phạm Võ Ngọc Hân-DX23TT12

Giảng viên hướng dẫn Nguyễn Hoàng Duy Thiện

## Phạm vi bản thử

Hàm tổng hợp câu hỏi một lựa chọn trả về số lượt và tỷ lệ phần trăm theo từng phương án. Mẫu số chỉ gồm phản hồi khớp với các phương án của câu hỏi. Kết quả giữ nguyên thứ tự phương án, kể cả khi chưa có người chọn.

## Chạy thử

Dùng Node.js 18 trở lên. Mở terminal tại thư mục gốc của dự án rồi chạy lệnh sau.

```sh
node setup/vi-du-khao-sat.mjs
node setup/vi-du-kiem-tra-trung.mjs
```

Ví dụ thứ nhất tổng hợp số lượt và tỷ lệ phần trăm từng phương án. Ví dụ thứ hai kiểm tra khóa định danh `${surveyId}_${uid}`, chặn một tài khoản gửi trùng phiếu khảo sát và kiểm tra đủ câu bắt buộc.

Xem [tổng hợp kết quả](scr/ket-qua.mjs), [kiểm tra gửi trùng](scr/kiem-tra-trung.mjs), [Firestore Security Rules](setup/firestore.rules) và [báo cáo tiến độ tuần 3](progress-report/tuan-03.md).
