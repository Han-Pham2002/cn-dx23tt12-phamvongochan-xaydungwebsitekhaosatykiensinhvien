import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardEdit,
  Clock,
  Eye,
  FileQuestion,
  Lock,
  Search,
} from 'lucide-react';
import { formatDateVN, getSurveyStatusLabel } from '../utils/formatters.js';

export function StudentDashboard({
  surveys,
  questions,
  userResponses,
  onSelectSurvey,
}) {
  const [filter, setFilter] = useState('all');
  const [keyword, setKeyword] = useState('');

  const responseBySurveyId = useMemo(() => {
    const map = new Map();
    for (const r of userResponses) {
      map.set(r.surveyId, r);
    }
    return map;
  }, [userResponses]);

  const questionCountBySurvey = useMemo(() => {
    const map = new Map();
    for (const q of questions) {
      map.set(q.surveyId, (map.get(q.surveyId) || 0) + 1);
    }
    return map;
  }, [questions]);

  const filteredSurveys = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return surveys.filter((s) => {
      const done = responseBySurveyId.has(s.id);
      if (filter === 'open' && (s.status !== 'open' || done)) return false;
      if (filter === 'done' && !done) return false;
      if (filter === 'closed' && s.status !== 'closed') return false;
      if (kw) {
        const hay = `${s.title} ${s.description} ${s.category}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [surveys, filter, keyword, responseBySurveyId]);

  const openCount = surveys.filter((s) => s.status === 'open').length;
  const doneCount = surveys.filter((s) => responseBySurveyId.has(s.id)).length;
  const pendingOpenCount = surveys.filter(
    (s) => s.status === 'open' && !responseBySurveyId.has(s.id)
  ).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Danh sách Đợt Khảo sát Sinh viên</h1>
          <p className="page-subtitle">
            Mỗi tài khoản sinh viên chỉ được thực hiện <strong>01 lần duy nhất</strong> cho mỗi đợt khảo sát.
          </p>
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: 22 }}>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
            <ClipboardEdit size={22} />
          </div>
          <div>
            <div className="kpi-value">{pendingOpenCount}</div>
            <div className="kpi-label">Khảo sát đang mở chờ bạn trả lời</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div className="kpi-value">{doneCount}</div>
            <div className="kpi-label">Đợt khảo sát bạn đã hoàn thành</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#f0f9ff', color: '#0284c7' }}>
            <Clock size={22} />
          </div>
          <div>
            <div className="kpi-value">{openCount} / {surveys.length}</div>
            <div className="kpi-label">Đợt khảo sát đang mở trên hệ thống</div>
          </div>
        </div>
      </div>

      <div
        className="card"
        style={{
          marginBottom: 20,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '14px 18px',
        }}
      >
        <div className="filter-pills">
          {[
            { id: 'all', label: `Tất cả (${surveys.length})` },
            { id: 'open', label: `Đang mở chưa làm (${pendingOpenCount})` },
            { id: 'done', label: `Đã tham gia (${doneCount})` },
            { id: 'closed', label: `Đã đóng (${surveys.filter((s) => s.status === 'closed').length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`pill-btn ${filter === item.id ? 'active' : ''}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: 240, flex: '0 1 280px' }}>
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
            placeholder="Tìm theo tên hoặc chủ đề..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
      </div>

      {filteredSurveys.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          Không có đợt khảo sát nào phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid-2">
          {filteredSurveys.map((survey) => {
            const myResponse = responseBySurveyId.get(survey.id);
            const qCount = questionCountBySurvey.get(survey.id) || 0;
            const canAnswer = survey.status === 'open' && !myResponse;

            return (
              <article
                key={survey.id}
                className="card card-hover"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}
              >
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <span className="badge badge-category">{survey.category || 'Khảo sát'}</span>
                    <span className={`badge ${survey.status === 'open' ? 'badge-open' : 'badge-closed'}`}>
                      {getSurveyStatusLabel(survey.status)}
                    </span>
                    {myResponse && (
                      <span className="badge badge-done">
                        <CheckCircle2 size={13} />
                        Đã hoàn thành
                      </span>
                    )}
                  </div>

                  <h3 style={{ margin: '0 0 8px', fontSize: '1.08rem', color: 'var(--tvu-navy)' }}>
                    {survey.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    {survey.description || 'Khảo sát thu thập ý kiến đóng góp của sinh viên.'}
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 14,
                      fontSize: '0.8rem',
                      color: 'var(--text-light)',
                      paddingTop: 12,
                      borderTop: '1px solid var(--border)',
                      marginBottom: 12,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <FileQuestion size={14} />
                      {qCount} câu hỏi
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Calendar size={14} />
                      {formatDateVN(survey.startDate)} – {formatDateVN(survey.endDate)}
                    </span>
                  </div>

                  {canAnswer ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      onClick={() => onSelectSurvey(survey)}
                    >
                      <ClipboardEdit size={16} />
                      <span>Tham gia khảo sát ngay</span>
                    </button>
                  ) : myResponse ? (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      onClick={() => onSelectSurvey(survey)}
                    >
                      <Eye size={16} />
                      <span>Xem lại câu trả lời đã gửi (Đã khóa 1 lần)</span>
                    </button>
                  ) : (
                    <button type="button" className="btn btn-secondary" style={{ width: '100%' }} disabled>
                      <Lock size={15} />
                      <span>Đợt khảo sát đã đóng</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
