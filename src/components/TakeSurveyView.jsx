import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  formatDateTimeVN,
  formatDateVN,
  getQuestionTypeLabel,
} from '../utils/formatters.js';
import { validateSurveySubmission } from '../utils/surveyStats.js';

export function TakeSurveyView({
  survey,
  questions,
  existingResponse,
  onSubmit,
  onBack,
}) {
  const [answers, setAnswers] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isReadOnly = Boolean(existingResponse) || survey.status !== 'open';

  useEffect(() => {
    if (existingResponse?.answers) {
      setAnswers(existingResponse.answers);
    } else {
      setAnswers({});
    }
    setFieldErrors({});
    setSubmitError('');
  }, [survey.id, existingResponse]);

  const handleSingleChange = (qId, optId) => {
    if (isReadOnly) return;
    setAnswers((prev) => ({ ...prev, [qId]: optId }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[qId];
      return next;
    });
  };

  const handleMultipleChange = (qId, optId) => {
    if (isReadOnly) return;
    setAnswers((prev) => {
      const current = Array.isArray(prev[qId]) ? prev[qId] : [];
      const exists = current.includes(optId);
      const nextList = exists
        ? current.filter((x) => x !== optId)
        : [...current, optId];
      return { ...prev, [qId]: nextList };
    });
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[qId];
      return next;
    });
  };

  const handleTextChange = (qId, value) => {
    if (isReadOnly) return;
    setAnswers((prev) => ({ ...prev, [qId]: value }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[qId];
      return next;
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (isReadOnly) return;
    setSubmitError('');

    const check = validateSurveySubmission(questions, answers);
    if (!check.isValid) {
      setFieldErrors(check.errors);
      setSubmitError('Vui lòng hoàn thành đầy đủ tất cả các câu hỏi có dấu bắt buộc (*).');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(survey.id, answers);
    } catch (err) {
      setSubmitError(err?.message || 'Không thể gửi phiếu khảo sát.');
      if (err?.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        style={{ marginBottom: 16 }}
        onClick={onBack}
      >
        <ArrowLeft size={15} />
        <span>Quay lại danh sách khảo sát</span>
      </button>

      <div className="card" style={{ marginBottom: 18, borderTop: '4px solid var(--tvu-blue)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <span className="badge badge-category">{survey.category || 'Khảo sát'}</span>
          <span className={`badge ${survey.status === 'open' ? 'badge-open' : 'badge-closed'}`}>
            {survey.status === 'open' ? 'Đang mở' : 'Đã đóng'}
          </span>
          {existingResponse && (
            <span className="badge badge-done">
              <CheckCircle2 size={13} />
              Đã hoàn thành lúc {formatDateTimeVN(existingResponse.submittedAt)}
            </span>
          )}
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: '1.4rem', color: 'var(--tvu-navy)' }}>
          {survey.title}
        </h1>
        <p style={{ margin: '0 0 10px', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          {survey.description}
        </p>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-light)' }}>
          Thời gian: {formatDateVN(survey.startDate)} – {formatDateVN(survey.endDate)} · Tổng số{' '}
          <strong>{questions.length}</strong> câu hỏi
        </div>
      </div>

      {existingResponse && (
        <div className="alert alert-success">
          <Lock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Bạn đã hoàn thành đợt khảo sát này!</strong> Mỗi tài khoản chỉ được gửi phản hồi 01 lần duy nhất (mã khóa định danh: <code>{existingResponse.id}</code>). Dưới đây là nội dung bạn đã lựa chọn ở chế độ chỉ xem.
          </div>
        </div>
      )}

      {!existingResponse && survey.status !== 'open' && (
        <div className="alert alert-warning">
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>Đợt khảo sát này đã đóng và không còn tiếp nhận thêm phiếu trả lời.</div>
        </div>
      )}

      {submitError && <div className="alert alert-danger">{submitError}</div>}

      <form onSubmit={handleFormSubmit}>
        {questions.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
            Đợt khảo sát này chưa có câu hỏi nào.
          </div>
        ) : (
          questions.map((q, index) => {
            const val = answers[q.id];
            const err = fieldErrors[q.id];

            return (
              <div
                key={q.id}
                className="card"
                style={{
                  marginBottom: 14,
                  borderColor: err ? 'var(--danger)' : undefined,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 10,
                    marginBottom: 12,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-main)' }}>
                    <span style={{ color: 'var(--tvu-blue)', marginRight: 6 }}>
                      Câu {index + 1}.
                    </span>
                    {q.text}
                    {q.required && (
                      <span style={{ color: 'var(--danger)', marginLeft: 4 }} title="Bắt buộc">
                        *
                      </span>
                    )}
                  </div>
                  <span className="badge badge-closed" style={{ fontSize: '0.72rem' }}>
                    {getQuestionTypeLabel(q.type)}
                  </span>
                </div>

                {q.type === 'single' && (
                  <div>
                    {(q.options || []).map((opt) => {
                      const selected = val === opt.id;
                      return (
                        <label
                          key={opt.id}
                          className={`option-choice ${selected ? 'selected' : ''} ${
                            isReadOnly ? 'readonly' : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            value={opt.id}
                            checked={selected}
                            disabled={isReadOnly}
                            onChange={() => handleSingleChange(q.id, opt.id)}
                          />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {q.type === 'multiple' && (
                  <div>
                    {(q.options || []).map((opt) => {
                      const list = Array.isArray(val) ? val : [];
                      const selected = list.includes(opt.id);
                      return (
                        <label
                          key={opt.id}
                          className={`option-choice ${selected ? 'selected' : ''} ${
                            isReadOnly ? 'readonly' : ''
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            disabled={isReadOnly}
                            onChange={() => handleMultipleChange(q.id, opt.id)}
                          />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {q.type === 'text' && (
                  <textarea
                    className="form-textarea"
                    placeholder={
                      isReadOnly
                        ? 'Không có ý kiến góp ý.'
                        : 'Nhập ý kiến đóng góp hoặc đề xuất của bạn...'
                    }
                    value={typeof val === 'string' ? val : ''}
                    disabled={isReadOnly}
                    onChange={(e) => handleTextChange(q.id, e.target.value)}
                  />
                )}

                {err && <div className="form-error">{err}</div>}
              </div>
            );
          })
        )}

        {!isReadOnly && questions.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={onBack}>
              Hủy bỏ
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={16} />
              <span>{submitting ? 'Đang gửi phiếu...' : 'Gửi phiếu khảo sát'}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
