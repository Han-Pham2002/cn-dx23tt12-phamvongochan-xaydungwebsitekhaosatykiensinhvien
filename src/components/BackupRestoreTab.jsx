import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileJson,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { formatDateTimeVN } from '../utils/formatters.js';
import { validateBackupPayload } from '../utils/surveyStats.js';

export function BackupRestoreTab({
  mode,
  counts,
  onExportBackup,
  onRestoreBackup,
  onResetSeed,
}) {
  const [pendingBackup, setPendingBackup] = useState(null);
  const [pendingSummary, setPendingSummary] = useState(null);
  const [parseError, setParseError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    setBusy(true);
    try {
      const payload = await onExportBackup();
      const jsonText = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tvu-survey-backup-${stamp}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e) => {
    setParseError('');
    setPendingBackup(null);
    setPendingSummary(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid) {
        setParseError(check.errors.join(' '));
        return;
      }
      setPendingBackup(parsed);
      setPendingSummary({ ...check.summary, fileName: file.name });
    } catch {
      setParseError('Không thể đọc file JSON. Vui lòng chọn đúng tệp sao lưu (.json) hợp lệ.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup) return;
    const ok = window.confirm(
      'Phục hồi dữ liệu từ tệp JSON này sẽ ghi đè dữ liệu hiện tại của 4 collection (users, surveys, questions, responses). Bạn có chắc chắn muốn tiếp tục?'
    );
    if (!ok) return;

    setBusy(true);
    try {
      await onRestoreBackup(pendingBackup);
      setPendingBackup(null);
      setPendingSummary(null);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    const ok = window.confirm(
      'Khôi phục toàn bộ dữ liệu về bộ dữ liệu mẫu mặc định (4 đợt khảo sát + 33 lượt phản hồi mẫu)?'
    );
    if (!ok) return;
    setBusy(true);
    try {
      await onResetSeed();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sao lưu &amp; Phục hồi CSDL Website</h1>
          <p className="page-subtitle">
            Xuất toàn bộ dữ liệu (<code>users</code>, <code>surveys</code>, <code>questions</code>, <code>responses</code>) ra tệp JSON an toàn, kiểm tra cấu trúc và phục hồi nhanh chóng khi có sự cố.
          </p>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 22 }}>
        <div className="kpi-card">
          <div>
            <div className="kpi-value">{counts.users}</div>
            <div className="kpi-label">Tài khoản (users)</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-value">{counts.surveys}</div>
            <div className="kpi-label">Đợt khảo sát (surveys)</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-value">{counts.questions}</div>
            <div className="kpi-label">Câu hỏi (questions)</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-value">{counts.responses}</div>
            <div className="kpi-label">Phản hồi (responses)</div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Export card */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <DatabaseBackup size={22} color="#175cd3" />
            <h2 style={{ margin: 0, fontSize: '1.12rem', color: 'var(--tvu-navy)' }}>
              1. Xuất bản sao lưu CSDL (.json)
            </h2>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: 0 }}>
            Đóng gói toàn bộ 4 collection cùng siêu dữ liệu (thời gian xuất, phiên bản, chế độ lưu trữ hiện tại:{' '}
            <strong>{mode === 'firebase' ? 'Cloud Firestore' : 'Demo Cục Bộ'}</strong>) thành 1 tệp JSON chuẩn.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={handleExport}
          >
            <Download size={16} />
            <span>{busy ? 'Đang xuất dữ liệu...' : 'Xuất bản sao lưu CSDL (.json)'}</span>
          </button>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

          <h3 style={{ margin: '0 0 8px', fontSize: '0.96rem', color: 'var(--tvu-navy)' }}>
            Khôi phục dữ liệu mẫu mặc định (Seed Data)
          </h3>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 0 }}>
            Nạp lại bộ dữ liệu mẫu gồm 4 đợt khảo sát tiêu biểu (Giảng dạy, Cơ sở vật chất, Đoàn – Hội, Thư viện) để trình diễn hoặc kiểm thử lại từ đầu.
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={handleReset}
          >
            <RefreshCw size={15} />
            <span>Khôi phục dữ liệu mẫu mặc định</span>
          </button>
        </section>

        {/* Restore card */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <Upload size={22} color="#059669" />
            <h2 style={{ margin: 0, fontSize: '1.12rem', color: 'var(--tvu-navy)' }}>
              2. Phục hồi CSDL từ tệp JSON
            </h2>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: 0 }}>
            Chọn tệp sao lưu <code>.json</code> đã xuất trước đó (hoặc <code>setup/seed-data.json</code>). Hệ thống sẽ kiểm tra tính hợp lệ và hiển thị xem trước số lượng bản ghi trước khi ghi đè.
          </p>

          <div className="form-group">
            <label className="form-label" htmlFor="backup-file-input">
              Chọn tệp sao lưu (.json):
            </label>
            <input
              id="backup-file-input"
              type="file"
              accept=".json,application/json"
              className="form-input"
              onChange={handleFileChange}
            />
          </div>

          {parseError && (
            <div className="alert alert-danger" style={{ marginTop: 10 }}>
              <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{parseError}</span>
            </div>
          )}

          {pendingSummary && (
            <div
              style={{
                background: '#f0fdf4',
                border: '1px solid #86efac',
                borderRadius: 12,
                padding: 14,
                marginTop: 12,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  fontWeight: 700,
                  color: '#166534',
                  marginBottom: 8,
                }}
              >
                <CheckCircle2 size={17} />
                <span>Tệp sao lưu hợp lệ — Sẵn sàng phục hồi</span>
              </div>
              <div style={{ fontSize: '0.83rem', color: '#14532d', marginBottom: 8 }}>
                <div>
                  <FileJson size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  Tệp: <strong>{pendingSummary.fileName}</strong> (v{pendingSummary.version})
                </div>
                {pendingSummary.exportedAt && (
                  <div>Thời điểm sao lưu: {formatDateTimeVN(pendingSummary.exportedAt)}</div>
                )}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                {[
                  ['users', pendingSummary.counts.users],
                  ['surveys', pendingSummary.counts.surveys],
                  ['questions', pendingSummary.counts.questions],
                  ['responses', pendingSummary.counts.responses],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    style={{
                      background: '#ffffff',
                      padding: '8px 6px',
                      borderRadius: 8,
                      textAlign: 'center',
                      border: '1px solid #bbf7d0',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#166534' }}>
                      {val}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#15803d' }}>{label}</div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-success"
                style={{ width: '100%' }}
                disabled={busy}
                onClick={handleConfirmRestore}
              >
                <Upload size={16} />
                <span>{busy ? 'Đang phục hồi dữ liệu...' : 'Xác nhận Phục hồi CSDL'}</span>
              </button>
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <ShieldCheck size={20} color="#175cd3" />
          <h3 style={{ margin: 0, fontSize: '1.02rem', color: 'var(--tvu-navy)' }}>
            Quy trình Sao lưu &amp; Phục hồi Mã nguồn Website + Cloud Firestore
          </h3>
        </div>
        <div className="grid-3" style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <div style={{ padding: 12, background: '#f8fafc', borderRadius: 10 }}>
            <strong style={{ color: 'var(--text-main)' }}>1. Sao lưu Mã nguồn Website</strong>
            <p style={{ margin: '6px 0 0' }}>
              Mã nguồn ReactJS được quản lý phiên bản trên GitHub và đóng gói build sản phẩm bằng lệnh <code>npm run build</code> (thư mục <code>dist/</code>).
            </p>
          </div>
          <div style={{ padding: 12, background: '#f8fafc', borderRadius: 10 }}>
            <strong style={{ color: 'var(--text-main)' }}>2. Bảo vệ Firestore Security Rules</strong>
            <p style={{ margin: '6px 0 0' }}>
              Tệp <code>setup/firestore.rules</code> kiểm soát phân quyền Admin/Sinh viên và khóa cứng mỗi tài khoản chỉ gửi 1 phiếu <code>responses/{'{surveyId}_{uid}'}</code>.
            </p>
          </div>
          <div style={{ padding: 12, background: '#f8fafc', borderRadius: 10 }}>
            <strong style={{ color: 'var(--text-main)' }}>3. Tài liệu vận hành chi tiết</strong>
            <p style={{ margin: '6px 0 0' }}>
              Xem đầy đủ hướng dẫn từng bước tại tệp <code>setup/HUONG_DAN_SAO_LUU_PHUC_HOI.md</code> trong thư mục dự án.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
