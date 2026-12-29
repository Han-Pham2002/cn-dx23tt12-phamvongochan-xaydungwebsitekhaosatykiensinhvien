import React from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Cloud,
  DatabaseBackup,
  FileSpreadsheet,
  GraduationCap,
  HardDrive,
  ListChecks,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function Header({ activeTab, onChangeTab }) {
  const { user, isAdmin, mode, logout } = useAuth();

  const adminTabs = [
    { id: 'admin-surveys', label: 'Đợt khảo sát', icon: FileSpreadsheet },
    { id: 'admin-questions', label: 'Câu hỏi', icon: ListChecks },
    { id: 'analytics', label: 'Thống kê & Biểu đồ', icon: BarChart3 },
    { id: 'backup', label: 'Sao lưu & Phục hồi', icon: DatabaseBackup },
    { id: 'student-surveys', label: 'Làm khảo sát', icon: ClipboardCheck },
  ];

  const studentTabs = [
    { id: 'student-surveys', label: 'Khảo sát sinh viên', icon: ClipboardCheck },
    { id: 'analytics', label: 'Kết quả thống kê', icon: BarChart3 },
  ];

  const tabs = isAdmin ? adminTabs : studentTabs;

  return (
    <>
      <div className={`mode-banner ${mode}`}>
        {mode === 'firebase' ? (
          <>
            <Cloud size={15} />
            <span>
              <strong>Chế độ Firebase Cloud:</strong> Đang kết nối trực tuyến Firebase Authentication &amp; Cloud Firestore.
            </span>
          </>
        ) : (
          <>
            <HardDrive size={15} />
            <span>
              <strong>Chế độ Demo Cục Bộ (Local Storage):</strong> Đầy đủ 7 chức năng &amp; dữ liệu mẫu sẵn sàng. Tạo file <code>.env</code> từ <code>.env.example</code> để chuyển sang Firebase thật.
            </span>
          </>
        )}
      </div>

      <header className="app-header">
        <div className="header-inner">
          <div className="brand-group">
            <div className="brand-icon">
              <GraduationCap size={22} />
            </div>
            <div>
              <div className="brand-title">TVU Survey</div>
              <div className="brand-sub">Khảo sát Ý kiến Sinh viên · ĐH Trà Vinh</div>
            </div>
          </div>

          <nav className="header-nav" aria-label="Điều hướng chính">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`nav-btn ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => onChangeTab(tab.id)}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="header-user">
            <div className="user-pill">
              <span className="user-name">{user?.displayName || user?.email}</span>
              <span className="user-role">
                {isAdmin ? (
                  <>
                    <ShieldCheck size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                    Quản trị viên (Admin)
                  </>
                ) : (
                  `Sinh viên · ${user?.className || 'TVU'}`
                )}
              </span>
            </div>
            <button type="button" className="btn btn-outline-light" onClick={logout}>
              <LogOut size={15} />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
