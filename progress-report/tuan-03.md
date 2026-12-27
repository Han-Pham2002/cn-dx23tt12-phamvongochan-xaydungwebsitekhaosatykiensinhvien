# Tiến độ tuần 3 · 21–27/12/2026

Phạm Võ Ngọc Hân · DX23TT12 · Khảo sát ý kiến sinh viên

## Kết quả đến ngày 22/12/2026

- [`scr/ket-qua.mjs`](../scr/ket-qua.mjs) — Viết hàm tổng hợp câu hỏi một lựa chọn bằng JavaScript để dùng trong bảng kết quả khảo sát.
- [`setup/vi-du-khao-sat.mjs`](../setup/vi-du-khao-sat.mjs) — Chạy dữ liệu mẫu có câu trả lời bị bỏ trống, mã lạ, phương án chưa được chọn và khảo sát chưa có phản hồi. Kiểm tra việc từ chối mã phương án trùng.

## Bước tiếp theo

Dùng kết quả tổng hợp để hiển thị bảng thống kê trong giao diện React.

## Cập nhật ngày 25/12/2026

- [`scr/kiem-tra-trung.mjs`](../scr/kiem-tra-trung.mjs) — Viết hàm tạo khóa định danh phản hồi `${surveyId}_${uid}`, kiểm tra giới hạn mỗi tài khoản chỉ gửi một lần cho mỗi khảo sát và kiểm tra đủ câu hỏi bắt buộc.
- [`setup/vi-du-kiem-tra-trung.mjs`](../setup/vi-du-kiem-tra-trung.mjs) — Kiểm thử nộp lần đầu, chặn nộp trùng cùng tài khoản và báo thiếu câu hỏi bắt buộc.
- [`setup/firestore.rules`](../setup/firestore.rules) — Bổ sung quy tắc bảo mật Cloud Firestore phân quyền Admin / Sinh viên và ràng buộc khóa phản hồi ở tầng cơ sở dữ liệu.
- [`thesis/doc/DE_CUONG_DO_AN_PHAM_VO_NGOC_HAN.docx`](../thesis/doc/DE_CUONG_DO_AN_PHAM_VO_NGOC_HAN.docx) — Lưu bản đề cương đồ án vào thư mục tài liệu của kho lưu trữ.

## Chốt tuần 3 (27/12/2026)

- [`scr/sao-luu.mjs`](../scr/sao-luu.mjs) — Viết hàm đóng gói tệp JSON sao lưu 4 collection (`users`, `surveys`, `questions`, `responses`) và kiểm tra tính toàn vẹn dữ liệu trước khi phục hồi.
- [`setup/vi-du-sao-luu.mjs`](../setup/vi-du-sao-luu.mjs) — Kiểm thử xuất/khôi phục gói JSON hợp lệ, chặn gói thiếu bảng và chặn phản hồi tham chiếu đợt khảo sát không tồn tại.
