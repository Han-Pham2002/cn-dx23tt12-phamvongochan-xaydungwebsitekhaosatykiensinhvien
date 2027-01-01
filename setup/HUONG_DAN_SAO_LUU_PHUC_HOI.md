# Hướng Dẫn Sao Lưu & Phục Hồi Website và Cơ Sở Dữ Liệu (TVU Survey)

Tài liệu này mô tả chi tiết quy trình thực hiện **Chức năng 7 – Sao lưu và phục hồi Website, cơ sở dữ liệu** cho đồ án **Xây dựng Website khảo sát ý kiến sinh viên** (Phạm Võ Ngọc Hân – `DX23TT12`).

---

## 1. Sao lưu & Phục hồi Cơ sở dữ liệu ngay trên Giao diện Quản trị (Admin)

Hệ thống hỗ trợ sao lưu và phục hồi thống nhất cho cả **Chế độ Demo Cục Bộ (Local Storage)** và **Chế độ Firebase Cloud (Cloud Firestore)**.

### 1.1. Quy trình Sao lưu (Export JSON)
1. Đăng nhập hệ thống bằng tài khoản **Quản trị viên (`admin@tvu.edu.vn`)**.
2. Chọn mục **Sao lưu & Phục hồi** trên thanh điều hướng.
3. Kiểm tra tổng số bản ghi hiện tại của 4 collection: `users`, `surveys`, `questions`, `responses`.
4. Nhấn nút **Xuất bản sao lưu CSDL (.json)**.
5. Trình duyệt sẽ tải về tệp dạng `tvu-survey-backup-YYYY-MM-DDTHH-MM-SS.json` có cấu trúc:
   ```json
   {
     "metadata": {
       "app": "TVU Survey - Website Khảo sát Ý kiến Sinh viên",
       "version": "1.0.0",
       "exportedAt": "2026-12-22T07:00:00.000Z",
       "mode": "local-demo"
     },
     "collections": {
       "users": [...],
       "surveys": [...],
       "questions": [...],
       "responses": [...]
     }
   }
   ```
6. Lưu trữ tệp `.json` vào thư mục sao lưu định kỳ (Google Drive / ổ đĩa ngoài / thư mục nội bộ).

### 1.2. Quy trình Phục hồi (Import / Restore JSON)
1. Trong tab **Sao lưu & Phục hồi**, chọn mục **2. Phục hồi CSDL từ tệp JSON**.
2. Chọn tệp `.json` đã sao lưu trước đó (hoặc dùng tệp mẫu chuẩn `setup/seed-data.json`).
3. Hệ thống tự động kiểm tra tính toàn vẹn dữ liệu (`validateBackupPayload`):
   - Kiểm tra đầy đủ 4 mảng `users`, `surveys`, `questions`, `responses`.
   - Kiểm tra khóa chính không rỗng, không trùng `surveyId`, `questionId`.
   - Kiểm tra không có phản hồi trùng cặp `(surveyId, uid)`.
4. Xem trước số lượng bản ghi của từng collection hiển thị trên màn hình.
5. Nhấn **Xác nhận Phục hồi CSDL**. Ở chế độ Firebase thật, hệ thống tự động chia lô (`writeBatch` tối đa 400 thao tác/lô) để ghi đè an toàn lên Cloud Firestore.

### 1.3. Khôi phục dữ liệu mẫu mặc định
- Nhấn nút **Khôi phục dữ liệu mẫu mặc định** để nạp lại 4 đợt khảo sát tiêu biểu (Chất lượng giảng dạy, Cơ sở vật chất, Hoạt động Đoàn – Hội, Dịch vụ Thư viện) cùng toàn bộ câu hỏi và phản hồi mẫu.

---

## 2. Cấu hình Bảo mật & Sao lưu trên Firebase Cloud

### 2.1. Triển khai Firestore Security Rules
1. Mở [Firebase Console](https://console.firebase.google.com/) → chọn Project → **Firestore Database** → tab **Rules**.
2. Sao chép toàn bộ nội dung tệp `setup/firestore.rules` dán vào trình soạn thảo và nhấn **Publish**.
3. Quy tắc này đảm bảo:
   - Chỉ Admin mới có quyền tạo/sửa/xóa đợt khảo sát và câu hỏi.
   - Mỗi sinh viên chỉ được tạo **01 document** phản hồi với ID bắt buộc dạng `${surveyId}_${uid}` khi đợt khảo sát có trạng thái `open`.

### 2.2. Sao lưu Firestore định kỳ bằng Google Cloud CLI (tùy chọn nâng cao)
Khi triển khai thực tế trên gói Blaze của Firebase, quản trị viên có thể sao lưu tự động sang Cloud Storage:
```bash
# Xuất toàn bộ Firestore ra bucket sao lưu
gcloud firestore export gs://<TEN-BUCKET-SAO-LUU>/tvu-survey-backup

# Phục hồi Firestore từ bản sao lưu
gcloud firestore import gs://<TEN-BUCKET-SAO-LUU>/tvu-survey-backup
```

---

## 3. Sao lưu & Phục hồi Mã nguồn Website

### 3.1. Sao lưu mã nguồn & bản build sản phẩm
- **Mã nguồn (Source Code):** Lưu trữ tập trung và theo dõi phiên bản bằng Git/GitHub (không đưa file `.env` chứa khóa bí mật lên kho công khai).
- **Bản đóng gói sản phẩm (Production Build):**
  ```bash
  npm install
  npm run build
  ```
  Thư mục `dist/` chứa toàn bộ tệp tĩnh HTML/CSS/JS đã tối ưu, có thể nén lại (`.zip`) để lưu trữ hoặc triển khai lên Firebase Hosting / Nginx / Vercel.

### 3.2. Quy trình khôi phục toàn bộ Website trên máy mới
1. Tải mã nguồn từ kho GitHub hoặc giải nén gói mã nguồn dự phòng.
2. Cài đặt Node.js (phiên bản 18 trở lên).
3. Chạy `npm install` tại thư mục gốc dự án.
4. (Nếu dùng Firebase) Sao chép `.env.example` thành `.env` và điền lại thông số Firebase Project; triển khai lại `setup/firestore.rules`.
5. Chạy `npm run dev` (hoặc nhấp đúp `CHAY_WEB.bat`) để khởi động hệ thống, đăng nhập tài khoản Admin và thực hiện bước **1.2 Phục hồi CSDL từ tệp JSON** để khôi phục nguyên trạng dữ liệu khảo sát.
