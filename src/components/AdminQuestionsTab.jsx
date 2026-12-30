import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { getQuestionTypeLabel } from '../utils/formatters.js';

function createInitialQuestionForm(surveyId) {
  return {
    surveyId,
    text: '',
    type: 'single',
    required: true,
    options: [
      { id: 'opt_1', label: 'Rất hài lòng' },
      { id: 'opt_2', label: 'Hài lòng' },
      { id: 'opt_3', label: 'Bình thường' },
      { id: 'opt_4', label: 'Chưa hài lòng' },
    ],
  };
}

export function AdminQuestionsTab({
  surveys,
  questions,
  selectedSurveyId,
  onSelectSurveyId,
  onCreateQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onReorderQuestion,
}) {
  const activeSurveyId = selectedSurveyId || surveys[0]?.id || '';

  useEffect(() => {
    if (!selectedSurveyId && surveys[0]?.id) {
      onSelectSurveyId(surveys[0].id);
    }
  }, [selectedSurveyId, surveys, onSelectSurveyId]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [form, setForm] = useState(() => createInitialQuestionForm(activeSurveyId));
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const surveyQuestions = useMemo(() => {
    return questions
      .filter((q) => q.surveyId === activeSurveyId)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [questions, activeSurveyId]);

  const currentSurvey = surveys.find((s) => s.id === activeSurveyId);

  const openCreateModal = () => {
    setEditingQuestion(null);
    setForm(createInitialQuestionForm(activeSurveyId));
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (q) => {
    setEditingQuestion(q);
    setForm({
      surveyId: q.surveyId,
      text: q.text,
      type: q.type,
      required: Boolean(q.required),
      options:
        q.options && q.options.length > 0
          ? q.options.map((o) => ({ ...o }))
          : [
              { id: 'opt_1', label: '' },
              { id: 'opt_2', label: '' },
            ],
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleOptionChange = (index, value) => {
    setForm((prev) => {
      const next = [...prev.options];
      next[index] = { ...next[index], label: value };
      return { ...prev, options: next };
    });
  };

  const addOptionRow = () => {
    setForm((prev) => ({
      ...prev,
      options: [
        ...prev.options,
        { id: `opt_${Date.now().toString(36).slice(-4)}_${prev.options.length + 1}`, label: '' },
      ],
    }));
  };

  const removeOptionRow = (index) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        surveyId: activeSurveyId,
      };
      if (editingQuestion) {
        await onUpdateQuestion(editingQuestion.id, payload);
      } else {
        await onCreateQuestion(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err?.message || 'Không thể lưu câu hỏi.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (q) => {
    const ok = window.confirm(`Xóa câu hỏi "${q.text}"?`);
    if (!ok) return;
    await onDeleteQuestion(q.id);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Câu hỏi &amp; Phương án Trả lời</h1>
          <p className="page-subtitle">
            Biên tập bộ câu hỏi trắc nghiệm 1 lựa chọn, nhiều lựa chọn và góp ý mở; sắp xếp thứ tự hiển thị cho từng đợt khảo sát.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!activeSurveyId}
          onClick={openCreateModal}
        >
          <Plus size={17} />
          <span>Thêm câu hỏi mới</span>
        </button>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <label className="form-label" htmlFor="select-survey-q">
          Chọn đợt khảo sát cần biên tập câu hỏi:
        </label>
        <select
          id="select-survey-q"
          className="form-select"
          style={{ marginTop: 6 }}
          value={activeSurveyId}
          onChange={(e) => onSelectSurveyId(e.target.value)}
        >
          {surveys.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} ({s.status === 'open' ? 'Đang mở' : 'Đã đóng'})
            </option>
          ))}
        </select>
        {currentSurvey && (
          <div style={{ marginTop: 10, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Hiện có <strong>{surveyQuestions.length}</strong> câu hỏi thuộc đợt khảo sát này.
          </div>
        )}
      </div>

      {surveyQuestions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
          Đợt khảo sát này chưa có câu hỏi nào. Hãy bấm <strong>Thêm câu hỏi mới</strong> để bắt đầu.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {surveyQuestions.map((q, index) => (
            <div key={q.id} className="card">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                }}
              >
                <div style={{ flex: '1 1 420px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                    <span className="badge badge-done">Câu {index + 1}</span>
                    <span className="badge badge-category">{getQuestionTypeLabel(q.type)}</span>
                    {q.required && <span className="badge badge-required">Bắt buộc</span>}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>
                    {q.text}
                  </div>

                  {q.type !== 'text' ? (
                    <ul
                      style={{
                        margin: '10px 0 0',
                        paddingLeft: 18,
                        color: 'var(--text-muted)',
                        fontSize: '0.88rem',
                      }}
                    >
                      {(q.options || []).map((opt) => (
                        <li key={opt.id} style={{ marginBottom: 4 }}>
                          {opt.label}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div
                      style={{
                        marginTop: 8,
                        fontSize: '0.84rem',
                        fontStyle: 'italic',
                        color: 'var(--text-light)',
                      }}
                    >
                      (Ô nhập văn bản tự do dành cho ý kiến góp ý của sinh viên)
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={index === 0}
                    title="Di chuyển lên"
                    onClick={() => onReorderQuestion(activeSurveyId, q.id, 'up')}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={index === surveyQuestions.length - 1}
                    title="Di chuyển xuống"
                    onClick={() => onReorderQuestion(activeSurveyId, q.id, 'down')}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEditModal(q)}
                  >
                    <Edit3 size={14} />
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(q)}
                  >
                    <Trash2 size={14} />
                    <span>Xóa</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.18rem', color: 'var(--tvu-navy)' }}>
                {editingQuestion ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            {formError && <div className="alert alert-danger">{formError}</div>}

            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Nội dung câu hỏi *</label>
                <textarea
                  className="form-textarea"
                  style={{ minHeight: 74 }}
                  placeholder="Nhập nội dung câu hỏi khảo sát..."
                  value={form.text}
                  onChange={(e) => setForm({ ...form, text: e.target.value })}
                  required
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Loại câu hỏi</label>
                  <select
                    className="form-select"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                  >
                    <option value="single">Chọn 1 phương án (Radio)</option>
                    <option value="multiple">Chọn nhiều phương án (Checkbox)</option>
                    <option value="text">Ý kiến góp ý mở (Văn bản)</option>
                  </select>
                </div>

                <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 12px',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 10,
                      cursor: 'pointer',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.required}
                      onChange={(e) => setForm({ ...form, required: e.target.checked })}
                    />
                    <span>Bắt buộc sinh viên trả lời</span>
                  </label>
                </div>
              </div>

              {form.type !== 'text' && (
                <div className="form-group">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 6,
                    }}
                  >
                    <label className="form-label" style={{ margin: 0 }}>
                      Danh sách phương án trả lời (tối thiểu 2)
                    </label>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={addOptionRow}
                    >
                      <Plus size={14} />
                      <span>Thêm phương án</span>
                    </button>
                  </div>

                  {form.options.map((opt, idx) => (
                    <div
                      key={opt.id}
                      style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}
                    >
                      <span
                        style={{
                          width: 24,
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: 'var(--text-light)',
                        }}
                      >
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        className="form-input"
                        placeholder={`Nội dung phương án ${idx + 1}`}
                        value={opt.label}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={form.options.length <= 2}
                        title="Xóa phương án"
                        onClick={() => removeOptionRow(idx)}
                      >
                        <Trash2 size={15} color="#dc2626" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : editingQuestion ? 'Lưu thay đổi' : 'Thêm câu hỏi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
