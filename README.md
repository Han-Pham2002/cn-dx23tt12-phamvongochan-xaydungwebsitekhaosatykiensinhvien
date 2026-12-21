# cn-dx23tt12-phamvongochan-xaydungwebsitekhaosatykiensinhvien
Đồ án chuyên ngành: Xây dựng website khảo sát ý kiến sinh viên. Họ và tên: Phạm Võ Ngọc Hân-DX23TT12

Giảng viên hướng dẫn Nguyễn Hoàng Duy Thiện

## Phạm vi bản thử

Hàm tổng hợp câu hỏi một lựa chọn trả về số lượt và tỷ lệ phần trăm theo từng phương án. Mẫu số chỉ gồm phản hồi khớp với các phương án của câu hỏi. Kết quả giữ nguyên thứ tự phương án, kể cả khi chưa có người chọn.

## Chạy thử

Dùng Node.js 18 trở lên. Mở terminal tại thư mục gốc của dự án rồi chạy lệnh sau.

```sh
node setup/vi-du-khao-sat.mjs
```

Với câu hỏi về thời gian tư vấn học tập, có ba phiếu hợp lệ. Một sinh viên chọn buổi sáng (33,3%), hai sinh viên chọn buổi chiều (66,7%) và chưa có ai chọn buổi tối.

Xem [mã xử lý](scr/ket-qua.mjs), [dữ liệu và kiểm thử](setup/vi-du-khao-sat.mjs) và [báo cáo tiến độ tuần 3](progress-report/tuan-03.md).
