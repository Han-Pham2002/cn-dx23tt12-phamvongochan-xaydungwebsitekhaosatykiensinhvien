import rawSeedData from '../../setup/seed-data.json';

export function getDefaultSeedData() {
  return JSON.parse(JSON.stringify(rawSeedData));
}

export const DEMO_QUICK_ACCOUNTS = [
  {
    uid: 'admin_01',
    email: 'admin@tvu.edu.vn',
    password: '123456',
    label: 'Quản trị viên (Admin)',
    role: 'admin',
    badge: 'Toàn quyền quản trị',
    description: 'Tạo khảo sát, câu hỏi, xem biểu đồ & sao lưu',
  },
  {
    uid: 'sv_01',
    email: 'sv01@tvu.edu.vn',
    password: '123456',
    label: 'Sinh viên 1 — Ngọc Hân',
    role: 'student',
    badge: 'sv01@tvu.edu.vn',
    description: 'Đã làm 1/3 khảo sát mở — tiện thử làm mới & xem lại',
  },
  {
    uid: 'sv_02',
    email: 'sv02@tvu.edu.vn',
    password: '123456',
    label: 'Sinh viên 2 — Minh Khoa',
    role: 'student',
    badge: 'sv02@tvu.edu.vn',
    description: 'Tài khoản sinh viên độc lập để kiểm thử 1 lần/khảo sát',
  },
];
