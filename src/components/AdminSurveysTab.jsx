import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Edit3,
  ListChecks,
  Lock,
  LockOpen,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatDateVN, getSurveyStatusLabel } from '../utils/formatters.js';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Chất lượng giảng dạy',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '2027-02-28',
  status: 'open',
};

export function AdminSurveysTab({
  surveys,
  questions,
  responses,
  onCreateSurvey,
  onUpdateSurvey,
  onToggleStatus,
  onDeleteSurvey,
  onManageQuestions,
  onViewAnalytics,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSurvey, setEditingSurvey] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const questionCounts = useMemo(() => {
    const map = new Map();
    for (const q of questions) map.set(q.surveyId, (map.get(q.surveyId) || 0) + 1);
    return map;
  }, [questions]);

  const responseCounts = useMemo(() => {
    const map = new Map();
    for (const r of responses) map.set(r.surveyId, (map.get(r.surveyId) || 0) + 1);
    return map;
  }, [responses]);

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return surveys.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (kw) {
        const hay = `${s.title} ${s.category} ${s.description}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [surveys, keyword, statusFilter]);

  const openCreateModal = () => {
    setEditingSurvey(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (survey) => {
    setEditingSurvey(survey);
    setForm({
      title: survey.title || '',
      description: survey.description || '',
      category: survey.category || 'Khảo sát chung',
      startDate: survey.startDate || '',
      endDate: survey.endDate || '',
      status: survey.status || 'open',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingSurvey) {
        await onUpdateSurvey(editingSurvey.id, form);
      } else {
        await onCreateSurvey(form);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (survey) => {
    const ok = window.confirm(
      `Bạn có chắc chắn muốn xóa đợt khảo sát "${survey.title}"?\nToàn bộ câu hỏi và phản hồi thuộc đợt này cũng sẽ bị xóa.`
    );
    if (!ok) return;
    await onDeleteSurvey(survey.id);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Đợt Khảo sát</h1>
          <p className="page-subtitle">
            Tạo mới, chỉnh sửa, đóng/mở và theo dõi số lượt tham gia của từng đợt khảo sát ý kiến sinh viên.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={17} />
          <span>Tạo đợt khảo sát mới</span>
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <div>
            <div className="kpi-value">{surveys.length}</div>
            <div className="kpi-label">Tổng số đợt khảo sát</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-value" style={{ color: 'var(--success)' }}>
              {surveys.filter((s) => s.status === 'open').length}
            </div>
            <div className="kpi-label">Đợt đang mở</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-value" style={{ color: 'var(--tvu-blue)' }}>
              {questions.length}
            </div>
            <div className="kpi-label">Tổng số câu hỏi</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-value" style={{ color: '#7c3aed' }}>
              {responses.length}
            </div>
            <div className="kpi-label">Tổng lượt phản hồi</div>
          </div>
        </div>
      </div>

      <div
        className="card"
        style={{
          marginBottom: 18,
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div className="filter-pills">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'open', label: 'Đang mở' },
            { id: 'closed', label: 'Đã đóng' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`pill-btn ${statusFilter === f.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: 240, flex: '0 1 300px' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#64748b',
            }}
          />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: 34 }}
            placeholder="Tìm đợt khảo sát..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Đợt khảo sát</th>
                <th>Thời gian</th>
                <th>Trạng thái</th>
                <th>Câu hỏi</th>
                <th>Phản hồi</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    Chưa có đợt khảo sát nào phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id}>
                    <td style={{ maxWidth: 360 }}>
                      <div style={{ fontWeight: 700, color: 'var(--tvu-navy)' }}>{s.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        <span className="badge badge-category" style={{ marginRight: 6, padding: '2px 8px' }}>
                          {s.category || 'Chung'}
                        </span>
                        {s.description?.slice(0, 95)}
                        {s.description?.length > 95 ? '...' : ''}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      <Calendar size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {formatDateVN(s.startDate)} – {formatDateVN(s.endDate)}
                    </td>
                    <td>
                      <span className={`badge ${s.status === 'open' ? 'badge-open' : 'badge-closed'}`}>
                        {getSurveyStatusLabel(s.status)}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700 }}>{questionCounts.get(s.id) || 0}</td>
                    <td style={{ fontWeight: 700, color: 'var(--tvu-blue)' }}>
                      {responseCounts.get(s.id) || 0}
                    </td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          title="Quản lý câu hỏi"
                          onClick={() => onManageQuestions(s.id)}
                        >
                          <ListChecks size={14} />
                          <span>Câu hỏi</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          title="Xem biểu đồ kết quả"
                          onClick={() => onViewAnalytics(s.id)}
                        >
                          <BarChart3 size={14} />
                          <span>Kết quả</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          title={s.status === 'open' ? 'Đóng khảo sát' : 'Mở lại khảo sát'}
                          onClick={() => onToggleStatus(s.id)}
                        >
                          {s.status === 'open' ? <Lock size={14} /> : <LockOpen size={14} />}
                          <span>{s.status === 'open' ? 'Đóng' : 'Mở'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          title="Chỉnh sửa"
                          onClick={() => openEditModal(s)}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          title="Xóa đợt khảo sát"
                          onClick={() => handleDelete(s)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--tvu-navy)' }}>
                {editingSurvey ? 'Chỉnh sửa đợt khảo sát' : 'Tạo đợt khảo sát mới'}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Tiêu đề đợt khảo sát *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="VD: Khảo sát ý kiến sinh viên về môn Lập trình Web"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Danh mục / Chủ đề</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="VD: Chất lượng giảng dạy, Cơ sở vật chất..."
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mô tả chi tiết</label>
                <textarea
                  className="form-textarea"
                  placeholder="Mục đích khảo sát, đối tượng sinh viên tham gia..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Ngày bắt đầu</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Ngày kết thúc</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Trạng thái</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="open">Đang mở (cho phép sinh viên làm bài)</option>
                  <option value="closed">Đã đóng (ngừng tiếp nhận phản hồi)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : editingSurvey ? 'Cập nhật khảo sát' : 'Tạo đợt khảo sát'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
