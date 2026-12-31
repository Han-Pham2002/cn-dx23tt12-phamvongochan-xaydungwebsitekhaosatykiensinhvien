import React, { useCallback, useEffect, useState } from 'react';
import { AdminQuestionsTab } from './components/AdminQuestionsTab.jsx';
import { AdminSurveysTab } from './components/AdminSurveysTab.jsx';
import { AnalyticsView } from './components/AnalyticsView.jsx';
import { BackupRestoreTab } from './components/BackupRestoreTab.jsx';
import { Header } from './components/Header.jsx';
import { LoginView } from './components/LoginView.jsx';
import { StudentDashboard } from './components/StudentDashboard.jsx';
import { TakeSurveyView } from './components/TakeSurveyView.jsx';
import { ToastList } from './components/Toast.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { dataService } from './services/dataService.js';

function AppShell() {
  const { user, loading, isAdmin, mode } = useAuth();
  const [activeTab, setActiveTab] = useState('student-surveys');
  const [surveys, setSurveys] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [responses, setResponses] = useState([]);
  const [users, setUsers] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [takingSurvey, setTakingSurvey] = useState(null);
  const [selectedSurveyId, setSelectedSurveyId] = useState('');
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refreshData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const [surveyList, questionList, responseList] = await Promise.all([
        dataService.listSurveys(),
        dataService.listAllQuestions(),
        dataService.listAllResponses(),
      ]);
      setSurveys(surveyList);
      setQuestions(questionList);
      setResponses(responseList);

      if (user.role === 'admin') {
        const userList = await dataService.listUsers();
        setUsers(userList);
      } else {
        setUsers([user]);
      }

      if (!selectedSurveyId && surveyList[0]?.id) {
        setSelectedSurveyId(surveyList[0].id);
      }
    } catch (err) {
      notify(err?.message || 'Không thể tải dữ liệu khảo sát.', 'error');
    } finally {
      setDataLoading(false);
    }
  }, [user, selectedSurveyId, notify]);

  useEffect(() => {
    if (!user) {
      setTakingSurvey(null);
      return;
    }
    setActiveTab(user.role === 'admin' ? 'admin-surveys' : 'student-surveys');
    refreshData();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChangeTab = (tabId) => {
    setActiveTab(tabId);
    setTakingSurvey(null);
  };

  // Admin Survey actions
  const handleCreateSurvey = async (form) => {
    const created = await dataService.createSurvey(form, user);
    await refreshData();
    setSelectedSurveyId(created.id);
    notify(`Đã tạo đợt khảo sát "${created.title}".`);
  };

  const handleUpdateSurvey = async (id, form) => {
    const updated = await dataService.updateSurvey(id, form);
    await refreshData();
    notify(`Đã cập nhật đợt khảo sát "${updated.title}".`);
  };

  const handleToggleSurveyStatus = async (id) => {
    const updated = await dataService.toggleSurveyStatus(id);
    await refreshData();
    notify(
      `Đã chuyển trạng thái "${updated.title}" sang ${
        updated.status === 'open' ? 'Đang mở' : 'Đã đóng'
      }.`
    );
  };

  const handleDeleteSurvey = async (id) => {
    await dataService.deleteSurvey(id);
    await refreshData();
    notify('Đã xóa đợt khảo sát và toàn bộ dữ liệu liên quan.', 'info');
  };

  // Admin Question actions
  const handleCreateQuestion = async (payload) => {
    await dataService.createQuestion(payload);
    await refreshData();
    notify('Đã thêm câu hỏi mới vào đợt khảo sát.');
  };

  const handleUpdateQuestion = async (id, payload) => {
    await dataService.updateQuestion(id, payload);
    await refreshData();
    notify('Đã cập nhật câu hỏi thành công.');
  };

  const handleDeleteQuestion = async (id) => {
    await dataService.deleteQuestion(id);
    await refreshData();
    notify('Đã xóa câu hỏi.', 'info');
  };

  const handleReorderQuestion = async (surveyId, questionId, direction) => {
    await dataService.reorderQuestion(surveyId, questionId, direction);
    await refreshData();
  };

  // Student submit survey response (enforces 1 response per surveyId + uid)
  const handleSubmitSurvey = async (surveyId, answers) => {
    await dataService.submitResponse({ surveyId, user, answers });
    await refreshData();
    notify('Cảm ơn bạn! Phiếu khảo sát đã được ghi nhận thành công.');
  };

  // Backup & Restore actions
  const handleExportBackup = async () => {
    const data = await dataService.exportBackup();
    notify('Đã xuất tệp sao lưu CSDL định dạng JSON thành công.');
    return data;
  };

  const handleRestoreBackup = async (payload) => {
    const summary = await dataService.restoreBackup(payload);
    await refreshData();
    notify(
      `Phục hồi thành công: ${summary.counts.surveys} khảo sát, ${summary.counts.questions} câu hỏi, ${summary.counts.responses} phản hồi.`
    );
  };

  const handleResetSeed = async () => {
    const counts = await dataService.resetToSeed();
    await refreshData();
    notify(
      `Đã khôi phục dữ liệu mẫu (${counts.surveys} khảo sát, ${counts.responses} phản hồi).`,
      'info'
    );
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--tvu-navy)' }}>
        Đang khởi tạo hệ thống TVU Survey...
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginView onNotify={notify} />
        <ToastList toasts={toasts} />
      </>
    );
  }

  const userResponses = responses.filter((r) => r.uid === user.uid);
  const activeTakingSurvey = takingSurvey
    ? surveys.find((s) => s.id === takingSurvey.id) || takingSurvey
    : null;
  const activeTakingQuestions = activeTakingSurvey
    ? questions
        .filter((q) => q.surveyId === activeTakingSurvey.id)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [];
  const activeExistingResponse = activeTakingSurvey
    ? userResponses.find((r) => r.surveyId === activeTakingSurvey.id) || null
    : null;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header activeTab={activeTab} onChangeTab={handleChangeTab} />

      <main className="main-container" style={{ flex: 1, width: '100%' }}>
        {dataLoading && surveys.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            Đang tải dữ liệu...
          </div>
        ) : activeTakingSurvey ? (
          <TakeSurveyView
            survey={activeTakingSurvey}
            questions={activeTakingQuestions}
            existingResponse={activeExistingResponse}
            onSubmit={handleSubmitSurvey}
            onBack={() => setTakingSurvey(null)}
          />
        ) : activeTab === 'admin-surveys' && isAdmin ? (
          <AdminSurveysTab
            surveys={surveys}
            questions={questions}
            responses={responses}
            onCreateSurvey={handleCreateSurvey}
            onUpdateSurvey={handleUpdateSurvey}
            onToggleStatus={handleToggleSurveyStatus}
            onDeleteSurvey={handleDeleteSurvey}
            onManageQuestions={(id) => {
              setSelectedSurveyId(id);
              setActiveTab('admin-questions');
            }}
            onViewAnalytics={(id) => {
              setSelectedSurveyId(id);
              setActiveTab('analytics');
            }}
          />
        ) : activeTab === 'admin-questions' && isAdmin ? (
          <AdminQuestionsTab
            surveys={surveys}
            questions={questions}
            selectedSurveyId={selectedSurveyId}
            onSelectSurveyId={setSelectedSurveyId}
            onCreateQuestion={handleCreateQuestion}
            onUpdateQuestion={handleUpdateQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onReorderQuestion={handleReorderQuestion}
          />
        ) : activeTab === 'analytics' ? (
          <AnalyticsView
            surveys={surveys}
            questions={questions}
            responses={responses}
            selectedSurveyId={selectedSurveyId}
            onSelectSurveyId={setSelectedSurveyId}
          />
        ) : activeTab === 'backup' && isAdmin ? (
          <BackupRestoreTab
            mode={mode}
            counts={{
              users: users.length,
              surveys: surveys.length,
              questions: questions.length,
              responses: responses.length,
            }}
            onExportBackup={handleExportBackup}
            onRestoreBackup={handleRestoreBackup}
            onResetSeed={handleResetSeed}
          />
        ) : (
          <StudentDashboard
            surveys={surveys}
            questions={questions}
            userResponses={userResponses}
            onSelectSurvey={(survey) => setTakingSurvey(survey)}
          />
        )}
      </main>

      <footer className="footer-note">
        <strong>TVU Survey</strong> — Đồ án Thực tập Chuyên ngành: Xây dựng Website khảo sát ý kiến sinh viên ·
        SVTH: <strong>Phạm Võ Ngọc Hân (DX23TT12)</strong> · GVHD: Nguyễn Hoàng Duy Thiện · Trường Đại học Trà Vinh
      </footer>

      <ToastList toasts={toasts} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
