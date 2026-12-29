import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cloud,
  DatabaseBackup,
  GraduationCap,
  HardDrive,
  Lock,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { DEMO_QUICK_ACCOUNTS } from '../data/seedData.js';

export function LoginView({ onNotify }) {
  const { mode, login, quickLogin, register } = useAuth();
  const [authTab, setAuthTab] = useState('login');
  const [email, setEmail] = useState('admin@tvu.edu.vn');
  const [password, setPassword] = useState('123456');
  const [displayName, setDisplayName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [className, setClassName] = useState('DX23TT12');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (authTab === 'login') {
        const u = await login(email, password);
        onNotify(`Đăng nhập thành công: ${u.displayName}`);
      } else {
        const u = await register({ email, password, displayName, studentId, className });
        onNotify(`Tạo tài khoản sinh viên thành công: ${u.displayName}`);
      }
    } catch (err) {
      setError(err?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogin = async (acc) => {
    setError('');
    setSubmitting(true);
    try {
      const u = await quickLogin(acc.email);
      onNotify(`Đã đăng nhập nhanh với vai trò ${u.role === 'admin' ? 'Quản trị viên' : 'Sinh viên'}: ${u.displayName}`);
    } catch (err) {
      setError(err?.message || 'Không thể đăng nhập nhanh.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className={`mode-banner ${mode}`}>
        {mode === 'firebase' ? (
          <>
            <Cloud size={15} />
            <span>
              <strong>Chế độ Firebase Cloud:</strong> Đang sử dụng Firebase Authentication &amp; Cloud Firestore.
            </span>
          </>
        ) : (
          <>
            <HardDrive size={15} />
            <span>
              <strong>Chế độ Demo Cục Bộ (Local Storage):</strong> Chưa cấu hình <code>.env</code> Firebase — hệ thống tự bật dữ liệu mẫu &amp; đăng nhập nhanh 1-click.
            </span>
          </>
        )}
      </div>

      <div className="login-shell">
        <div className="login-grid">
          <section className="login-hero">
            <div>
              <div className="brand-group">
                <div className="brand-icon">
                  <GraduationCap size={24} />
                </div>
                <div>
                  <div className="brand-title">TVU SURVEY</div>
                  <div className="brand-sub">Trường Đại học Trà Vinh · Khoa Kỹ thuật &amp; Công nghệ</div>
                </div>
              </div>

              <h1>Hệ thống Khảo sát Ý kiến Sinh viên Trực tuyến</h1>
              <p>
                Nền tảng thu thập phản hồi tập trung bằng ReactJS, Firebase và Chart.js — bảo đảm mỗi tài khoản chỉ gửi 1 phiếu cho mỗi đợt khảo sát và trực quan hóa số liệu tức thời.
              </p>

              <ul className="hero-features">
                <li>
                  <CheckCircle2 size={17} color="#38bdf8" />
                  <span>Quản lý đợt khảo sát, câu hỏi đa dạng (1 chọn, nhiều chọn, góp ý mở)</span>
                </li>
                <li>
                  <Lock size={17} color="#38bdf8" />
                  <span>Khóa trùng lặp theo định danh ghép (surveyId + uid) &amp; Firestore Rules</span>
                </li>
                <li>
                  <BarChart3 size={17} color="#38bdf8" />
                  <span>Tổng hợp bảng số liệu &amp; biểu đồ cột / tròn bằng Chart.js</span>
                </li>
                <li>
                  <DatabaseBackup size={17} color="#38bdf8" />
                  <span>Sao lưu và phục hồi toàn bộ CSDL định dạng JSON an toàn</span>
                </li>
              </ul>
            </div>

            {mode === 'local' ? (
              <div className="quick-login-card">
                <div style={{ fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Users size={16} />
                  <span>Đăng nhập nhanh 1-click (Chế độ Demo Cục Bộ)</span>
                </div>
                <div className="quick-login-list">
                  {DEMO_QUICK_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      className="quick-account-btn"
                      disabled={submitting}
                      onClick={() => handleQuickLogin(acc)}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.87rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                          {acc.role === 'admin' ? <ShieldCheck size={15} color="#175cd3" /> : <GraduationCap size={15} color="#059669" />}
                          <span>{acc.label}</span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>
                          {acc.badge} · {acc.description}
                        </div>
                      </div>
                      <ArrowRight size={16} color="#175cd3" style={{ flexShrink: 0 }} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="quick-login-card">
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  Kết nối Firebase Authentication đang hoạt động
                </div>
                <p style={{ fontSize: '0.8rem', marginTop: 6, color: '#e0f2fe' }}>
                  Đăng nhập bằng tài khoản đã tạo trong Firebase Console hoặc chuyển sang tab Đăng ký để tạo tài khoản sinh viên mới.
                </p>
              </div>
            )}
          </section>

          <section className="login-panel">
            <div className="tab-switcher">
              <button
                type="button"
                className={authTab === 'login' ? 'active' : ''}
                onClick={() => {
                  setAuthTab('login');
                  setError('');
                }}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                className={authTab === 'register' ? 'active' : ''}
                onClick={() => {
                  setAuthTab('register');
                  setError('');
                  setEmail('');
                  setPassword('');
                }}
              >
                Đăng ký Sinh viên
              </button>
            </div>

            <h2 style={{ margin: '0 0 6px', fontSize: '1.3rem', color: 'var(--tvu-navy)' }}>
              {authTab === 'login' ? 'Chào mừng trở lại' : 'Tạo tài khoản sinh viên'}
            </h2>
            <p style={{ margin: '0 0 18px', fontSize: '0.87rem', color: 'var(--text-muted)' }}>
              {authTab === 'login'
                ? 'Nhập email và mật khẩu để truy cập hệ thống khảo sát ý kiến sinh viên.'
                : 'Đăng ký tài khoản mới để tham gia các đợt khảo sát đang mở.'}
            </p>

            {error && <div className="alert alert-danger">{error}</div>}

            <form onSubmit={handleSubmit}>
              {authTab === 'register' && (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-name">
                      Họ và tên sinh viên *
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      className="form-input"
                      placeholder="VD: Phạm Võ Ngọc Hân"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid-2" style={{ gap: 12 }}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="reg-mssv">
                        Mã số sinh viên (MSSV)
                      </label>
                      <input
                        id="reg-mssv"
                        type="text"
                        className="form-input"
                        placeholder="VD: 110123015"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="reg-class">
                        Lớp
                      </label>
                      <input
                        id="reg-class"
                        type="text"
                        className="form-input"
                        placeholder="DX23TT12"
                        value={className}
                        onChange={(e) => setClassName(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="auth-email">
                  Email *
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="form-input"
                  placeholder="sinhvien@tvu.edu.vn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="auth-pass">
                  Mật khẩu *
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  className="form-input"
                  placeholder="Tối thiểu 6 ký tự"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '11px 16px', marginTop: 6 }}
                disabled={submitting}
              >
                {authTab === 'login' ? (
                  <>
                    <Lock size={16} />
                    <span>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập hệ thống'}</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={16} />
                    <span>{submitting ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}</span>
                  </>
                )}
              </button>
            </form>

            {mode === 'local' && authTab === 'login' && (
              <div
                style={{
                  marginTop: 18,
                  padding: '10px 12px',
                  background: '#f8fafc',
                  border: '1px dashed var(--border-strong)',
                  borderRadius: 10,
                  fontSize: '0.8rem',
                  color: 'var(--text-muted)',
                }}
              >
                <strong>Tài khoản mẫu cục bộ:</strong> mật khẩu mặc định là <code>123456</code> cho{' '}
                <code>admin@tvu.edu.vn</code>, <code>sv01@tvu.edu.vn</code>, <code>sv02@tvu.edu.vn</code>.
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
