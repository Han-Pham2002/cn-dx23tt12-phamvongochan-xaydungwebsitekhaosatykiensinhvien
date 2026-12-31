import React, { useEffect, useMemo, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  BarChart3,
  FileQuestion,
  MessageSquareText,
  PieChart,
  Users,
} from 'lucide-react';
import {
  formatDateTimeVN,
  formatDateVN,
  getQuestionTypeLabel,
  getSurveyStatusLabel,
} from '../utils/formatters.js';
import { aggregateSurveyStats } from '../utils/surveyStats.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const PALETTE = [
  '#175cd3',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#ec4899',
  '#14b8a6',
];

function QuestionChart({ stat, chartType }) {
  const labels = stat.rows.map((r) =>
    r.label.length > 34 ? `${r.label.slice(0, 34)}…` : r.label
  );
  const counts = stat.rows.map((r) => r.count);
  const colors = stat.rows.map((_, i) => PALETTE[i % PALETTE.length]);

  const data = {
    labels,
    datasets: [
      {
        label: 'Số lượt chọn',
        data: counts,
        backgroundColor: colors,
        borderColor: chartType === 'doughnut' ? '#ffffff' : colors,
        borderWidth: chartType === 'doughnut' ? 2 : 0,
        borderRadius: chartType === 'bar' ? 7 : 0,
      },
    ],
  };

  if (chartType === 'doughnut') {
    return (
      <div className="chart-box">
        <Doughnut
          data={data}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom',
                labels: { boxWidth: 12, font: { size: 11 } },
              },
              tooltip: {
                callbacks: {
                  label: (ctx) => {
                    const row = stat.rows[ctx.dataIndex];
                    return ` ${row.label}: ${row.count} lượt (${row.percent}%)`;
                  },
                },
              },
            },
          }}
        />
      </div>
    );
  }

  return (
    <div className="chart-box">
      <Bar
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const row = stat.rows[ctx.dataIndex];
                  return ` ${row.count} lượt (${row.percent}%)`;
                },
              },
            },
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { precision: 0 },
              grid: { color: '#f1f5f9' },
            },
            x: {
              grid: { display: false },
              ticks: { font: { size: 11 } },
            },
          },
        }}
      />
    </div>
  );
}

export function AnalyticsView({
  surveys,
  questions,
  responses,
  selectedSurveyId,
  onSelectSurveyId,
}) {
  const activeSurveyId = selectedSurveyId || surveys[0]?.id || '';
  const [chartType, setChartType] = useState('bar');

  useEffect(() => {
    if (!selectedSurveyId && surveys[0]?.id) {
      onSelectSurveyId(surveys[0].id);
    }
  }, [selectedSurveyId, surveys, onSelectSurveyId]);

  const activeSurvey = surveys.find((s) => s.id === activeSurveyId) || null;

  const stats = useMemo(() => {
    if (!activeSurvey) return null;
    return aggregateSurveyStats(activeSurvey, questions, responses);
  }, [activeSurvey, questions, responses]);

  if (!activeSurvey || !stats) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
        Chưa có đợt khảo sát nào để hiển thị thống kê.
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tổng hợp &amp; Biểu đồ Kết quả Khảo sát</h1>
          <p className="page-subtitle">
            Tự động tổng hợp số lượt bình chọn, tỷ lệ phần trăm (%) và trực quan hóa bằng thư viện <strong>Chart.js</strong>.
          </p>
        </div>

        <div className="filter-pills">
          <button
            type="button"
            className={`pill-btn ${chartType === 'bar' ? 'active' : ''}`}
            onClick={() => setChartType('bar')}
          >
            <BarChart3 size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Biểu đồ cột (Bar)
          </button>
          <button
            type="button"
            className={`pill-btn ${chartType === 'doughnut' ? 'active' : ''}`}
            onClick={() => setChartType('doughnut')}
          >
            <PieChart size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Biểu đồ tròn (Doughnut)
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <label className="form-label" htmlFor="select-analytics-survey">
          Chọn đợt khảo sát cần thống kê:
        </label>
        <select
          id="select-analytics-survey"
          className="form-select"
          style={{ marginTop: 6 }}
          value={activeSurveyId}
          onChange={(e) => onSelectSurveyId(e.target.value)}
        >
          {surveys.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} ({getSurveyStatusLabel(s.status)})
            </option>
          ))}
        </select>
      </div>

      <div className="grid-4" style={{ marginBottom: 22 }}>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
            <Users size={21} />
          </div>
          <div>
            <div className="kpi-value">{stats.totalResponses}</div>
            <div className="kpi-label">Tổng phiếu tham gia</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#f0f9ff', color: '#0284c7' }}>
            <FileQuestion size={21} />
          </div>
          <div>
            <div className="kpi-value">{stats.totalQuestions}</div>
            <div className="kpi-label">Số câu hỏi trong đợt</div>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div style={{ marginBottom: 4 }}>
              <span
                className={`badge ${activeSurvey.status === 'open' ? 'badge-open' : 'badge-closed'}`}
              >
                {getSurveyStatusLabel(activeSurvey.status)}
              </span>
            </div>
            <div className="kpi-label">Trạng thái đợt khảo sát</div>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main)' }}>
              {formatDateVN(activeSurvey.startDate)} – {formatDateVN(activeSurvey.endDate)}
            </div>
            <div className="kpi-label">Thời gian triển khai</div>
          </div>
        </div>
      </div>

      {stats.questionStats.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
          Đợt khảo sát này chưa có câu hỏi nào.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {stats.questionStats.map((qStat, idx) => (
            <section key={qStat.questionId} className="card">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 14,
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                    <span className="badge badge-done">Câu {idx + 1}</span>
                    <span className="badge badge-category">{getQuestionTypeLabel(qStat.type)}</span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--tvu-navy)' }}>
                    {qStat.questionText}
                  </h3>
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {qStat.totalAnswered} / {qStat.totalResponses} phiếu trả lời
                </div>
              </div>

              {qStat.type === 'text' ? (
                <div>
                  {qStat.textResponses.length === 0 ? (
                    <div style={{ color: 'var(--text-light)', fontSize: '0.88rem', fontStyle: 'italic' }}>
                      Chưa có ý kiến góp ý nào cho câu hỏi này.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {qStat.textResponses.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            padding: '12px 14px',
                            background: '#f8fafc',
                            border: '1px solid var(--border)',
                            borderRadius: 10,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: 9,
                              fontSize: '0.9rem',
                            }}
                          >
                            <MessageSquareText
                              size={16}
                              color="#175cd3"
                              style={{ flexShrink: 0, marginTop: 3 }}
                            />
                            <div>
                              <div style={{ color: 'var(--text-main)' }}>{item.text}</div>
                              <div
                                style={{
                                  fontSize: '0.76rem',
                                  color: 'var(--text-light)',
                                  marginTop: 4,
                                }}
                              >
                                {item.userName}
                                {item.studentId ? ` (${item.studentId})` : ''} ·{' '}
                                {formatDateTimeVN(item.submittedAt)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="analytics-question-grid">
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Phương án trả lời</th>
                          <th style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>Số lượt</th>
                          <th style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>Tỷ lệ (%)</th>
                          <th style={{ width: 120 }}>Biểu thị</th>
                        </tr>
                      </thead>
                      <tbody>
                        {qStat.rows.map((row) => (
                          <tr key={row.optionId}>
                            <td style={{ fontWeight: 500 }}>{row.label}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700 }}>{row.count}</td>
                            <td
                              style={{
                                textAlign: 'right',
                                fontWeight: 700,
                                color: 'var(--tvu-blue)',
                              }}
                            >
                              {row.percent.toFixed(1)}%
                            </td>
                            <td>
                              <div className="pct-bar-track">
                                <div
                                  className="pct-bar-fill"
                                  style={{ width: `${Math.min(100, row.percent)}%` }}
                                />
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {qStat.type === 'multiple' && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', marginTop: 8 }}>
                        * Câu hỏi nhiều lựa chọn: tỷ lệ % tính trên {qStat.totalAnswered} sinh viên đã trả lời câu này (tổng cộng {qStat.totalSelections} lượt tích chọn).
                      </div>
                    )}
                  </div>

                  <QuestionChart stat={qStat} chartType={chartType} />
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
