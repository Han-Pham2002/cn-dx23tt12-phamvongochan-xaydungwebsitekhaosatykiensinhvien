import {
  buildResponseId,
  generateId,
} from '../utils/formatters.js';
import {
  validateBackupPayload,
  validateSurveySubmission,
} from '../utils/surveyStats.js';

const DB_KEY = 'tvu_survey_db_v1';
const SESSION_KEY = 'tvu_survey_session_v1';
const PASSWORDS_KEY = 'tvu_survey_passwords_v1';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

export function createLocalService(storageAdapter, getSeedFn) {
  const storage =
    storageAdapter ||
    (typeof window !== 'undefined' && window.localStorage
      ? window.localStorage
      : createMemoryStorage());

  function loadSeedCollections() {
    const seed = getSeedFn();
    return {
      users: seed.collections.users || [],
      surveys: seed.collections.surveys || [],
      questions: seed.collections.questions || [],
      responses: seed.collections.responses || [],
    };
  }

  function ensureDb() {
    const raw = storage.getItem(DB_KEY);
    if (!raw) {
      const seeded = loadSeedCollections();
      storage.setItem(DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
    try {
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        !Array.isArray(parsed.users) ||
        !Array.isArray(parsed.surveys) ||
        !Array.isArray(parsed.questions) ||
        !Array.isArray(parsed.responses)
      ) {
        const seeded = loadSeedCollections();
        storage.setItem(DB_KEY, JSON.stringify(seeded));
        return seeded;
      }
      return parsed;
    } catch {
      const seeded = loadSeedCollections();
      storage.setItem(DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
  }

  function saveDb(db) {
    storage.setItem(DB_KEY, JSON.stringify(db));
  }

  function loadPasswords() {
    const raw = storage.getItem(PASSWORDS_KEY);
    if (!raw) return {};
    try {
      return JSON.parse(raw) || {};
    } catch {
      return {};
    }
  }

  function savePasswords(map) {
    storage.setItem(PASSWORDS_KEY, JSON.stringify(map));
  }

  function setSession(user) {
    if (!user) {
      storage.removeItem(SESSION_KEY);
    } else {
      storage.setItem(SESSION_KEY, JSON.stringify(user));
    }
  }

  function getSession() {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const sessionUser = JSON.parse(raw);
      const db = ensureDb();
      const fresh = db.users.find((u) => u.uid === sessionUser.uid);
      return fresh || sessionUser;
    } catch {
      return null;
    }
  }

  return {
    mode: 'local',

    async getCurrentUser() {
      return getSession();
    },

    onAuthChange(callback) {
      callback(getSession());
      return () => {};
    },

    async login(email, password) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized || !password) {
        throw new Error('Vui lòng nhập đầy đủ email và mật khẩu.');
      }
      const db = ensureDb();
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        throw new Error('Không tìm thấy tài khoản với email này.');
      }
      const passwords = loadPasswords();
      const expected = passwords[normalized] || '123456';
      if (password !== expected) {
        throw new Error('Mật khẩu chưa chính xác. (Mật khẩu tài khoản mẫu: 123456)');
      }
      setSession(user);
      return user;
    },

    async quickLogin(email) {
      const normalized = String(email || '').trim().toLowerCase();
      const db = ensureDb();
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        throw new Error('Tài khoản mẫu không tồn tại. Hãy thử khôi phục dữ liệu mẫu.');
      }
      setSession(user);
      return user;
    },

    async register({ email, password, displayName, studentId = '', className = '' }) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized || !password || !displayName?.trim()) {
        throw new Error('Vui lòng nhập đầy đủ họ tên, email và mật khẩu.');
      }
      if (password.length < 6) {
        throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
      }
      const db = ensureDb();
      if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
        throw new Error('Email này đã được đăng ký trước đó.');
      }
      const newUser = {
        uid: generateId('sv'),
        email: normalized,
        displayName: displayName.trim(),
        studentId: studentId.trim() || 'TVU-NEW',
        className: className.trim() || 'DX23TT12',
        role: 'student',
        createdAt: new Date().toISOString(),
      };
      db.users.push(newUser);
      saveDb(db);

      const passwords = loadPasswords();
      passwords[normalized] = password;
      savePasswords(passwords);

      setSession(newUser);
      return newUser;
    },

    async logout() {
      setSession(null);
    },

    async listUsers() {
      return [...ensureDb().users];
    },

    // ===== CHỨC NĂNG 1: QUẢN LÝ ĐỢT KHẢO SÁT =====
    async listSurveys() {
      const db = ensureDb();
      return [...db.surveys].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
    },

    async createSurvey(data, currentUser) {
      const db = ensureDb();
      const now = new Date().toISOString();
      const survey = {
        id: generateId('survey'),
        title: String(data.title || '').trim(),
        description: String(data.description || '').trim(),
        category: String(data.category || 'Khảo sát chung').trim(),
        startDate: data.startDate || now.slice(0, 10),
        endDate: data.endDate || now.slice(0, 10),
        status: data.status === 'closed' ? 'closed' : 'open',
        createdBy: currentUser?.uid || 'admin_01',
        createdAt: now,
        updatedAt: now,
      };
      if (!survey.title) {
        throw new Error('Tiêu đề đợt khảo sát không được để trống.');
      }
      db.surveys.unshift(survey);
      saveDb(db);
      return survey;
    },

    async updateSurvey(surveyId, updates) {
      const db = ensureDb();
      const idx = db.surveys.findIndex((s) => s.id === surveyId);
      if (idx === -1) throw new Error('Không tìm thấy đợt khảo sát.');
      const next = {
        ...db.surveys[idx],
        title: updates.title !== undefined ? String(updates.title).trim() : db.surveys[idx].title,
        description:
          updates.description !== undefined
            ? String(updates.description).trim()
            : db.surveys[idx].description,
        category:
          updates.category !== undefined
            ? String(updates.category).trim()
            : db.surveys[idx].category,
        startDate: updates.startDate ?? db.surveys[idx].startDate,
        endDate: updates.endDate ?? db.surveys[idx].endDate,
        status: updates.status ?? db.surveys[idx].status,
        updatedAt: new Date().toISOString(),
      };
      if (!next.title) throw new Error('Tiêu đề đợt khảo sát không được để trống.');
      db.surveys[idx] = next;
      saveDb(db);
      return next;
    },

    async toggleSurveyStatus(surveyId) {
      const db = ensureDb();
      const target = db.surveys.find((s) => s.id === surveyId);
      if (!target) throw new Error('Không tìm thấy đợt khảo sát.');
      const nextStatus = target.status === 'open' ? 'closed' : 'open';
      return this.updateSurvey(surveyId, { status: nextStatus });
    },

    async deleteSurvey(surveyId) {
      const db = ensureDb();
      db.surveys = db.surveys.filter((s) => s.id !== surveyId);
      db.questions = db.questions.filter((q) => q.surveyId !== surveyId);
      db.responses = db.responses.filter((r) => r.surveyId !== surveyId);
      saveDb(db);
    },

    // ===== CHỨC NĂNG 2: QUẢN LÝ CÂU HỎI & PHƯƠNG ÁN TRẢ LỜI =====
    async listAllQuestions() {
      return [...ensureDb().questions].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    },

    async listQuestions(surveyId) {
      return ensureDb()
        .questions.filter((q) => q.surveyId === surveyId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    },

    async createQuestion(data) {
      const db = ensureDb();
      const text = String(data.text || '').trim();
      if (!text) throw new Error('Nội dung câu hỏi không được để trống.');

      const type = ['single', 'multiple', 'text'].includes(data.type) ? data.type : 'single';
      const cleanedOptions =
        type === 'text'
          ? []
          : (data.options || [])
              .map((opt, idx) => ({
                id: opt.id || `opt_${idx + 1}`,
                label: String(opt.label || '').trim(),
              }))
              .filter((opt) => opt.label.length > 0);

      if (type !== 'text' && cleanedOptions.length < 2) {
        throw new Error('Câu hỏi trắc nghiệm cần ít nhất 2 phương án trả lời.');
      }

      const existing = db.questions.filter((q) => q.surveyId === data.surveyId);
      const maxOrder = existing.reduce((max, q) => Math.max(max, q.order ?? 0), 0);

      const question = {
        id: generateId('q'),
        surveyId: data.surveyId,
        order: maxOrder + 1,
        text,
        type,
        required: Boolean(data.required),
        options: cleanedOptions,
      };
      db.questions.push(question);
      saveDb(db);
      return question;
    },

    async updateQuestion(questionId, data) {
      const db = ensureDb();
      const idx = db.questions.findIndex((q) => q.id === questionId);
      if (idx === -1) throw new Error('Không tìm thấy câu hỏi.');

      const text = String(data.text ?? db.questions[idx].text).trim();
      if (!text) throw new Error('Nội dung câu hỏi không được để trống.');

      const type = ['single', 'multiple', 'text'].includes(data.type)
        ? data.type
        : db.questions[idx].type;

      const cleanedOptions =
        type === 'text'
          ? []
          : (data.options ?? db.questions[idx].options)
              .map((opt, i) => ({
                id: opt.id || `opt_${i + 1}`,
                label: String(opt.label || '').trim(),
              }))
              .filter((opt) => opt.label.length > 0);

      if (type !== 'text' && cleanedOptions.length < 2) {
        throw new Error('Câu hỏi trắc nghiệm cần ít nhất 2 phương án trả lời.');
      }

      const next = {
        ...db.questions[idx],
        text,
        type,
        required: data.required !== undefined ? Boolean(data.required) : db.questions[idx].required,
        options: cleanedOptions,
      };
      db.questions[idx] = next;
      saveDb(db);
      return next;
    },

    async deleteQuestion(questionId) {
      const db = ensureDb();
      const target = db.questions.find((q) => q.id === questionId);
      if (!target) return;
      db.questions = db.questions.filter((q) => q.id !== questionId);
      // Đánh lại số thứ tự các câu còn lại trong cùng khảo sát
      const sameSurvey = db.questions
        .filter((q) => q.surveyId === target.surveyId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      sameSurvey.forEach((q, idx) => {
        q.order = idx + 1;
      });
      saveDb(db);
    },

    async reorderQuestion(surveyId, questionId, direction) {
      const db = ensureDb();
      const list = db.questions
        .filter((q) => q.surveyId === surveyId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      const idx = list.findIndex((q) => q.id === questionId);
      if (idx === -1) return list;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= list.length) return list;

      const [moved] = list.splice(idx, 1);
      list.splice(targetIdx, 0, moved);
      list.forEach((q, i) => {
        q.order = i + 1;
      });
      saveDb(db);
      return list;
    },

    // ===== CHỨC NĂNG 3 & 4: LÀM KHẢO SÁT & CHẶN GỬI TRÙNG 1 LẦN/TÀI KHOẢN =====
    async listAllResponses() {
      return [...ensureDb().responses];
    },

    async listResponses(surveyId) {
      return ensureDb().responses.filter((r) => r.surveyId === surveyId);
    },

    async getUserResponses(uid) {
      return ensureDb().responses.filter((r) => r.uid === uid);
    },

    async getUserResponse(surveyId, uid) {
      const compositeId = buildResponseId(surveyId, uid);
      return (
        ensureDb().responses.find(
          (r) => r.id === compositeId || (r.surveyId === surveyId && r.uid === uid)
        ) || null
      );
    },

    async submitResponse({ surveyId, user, answers }) {
      if (!user?.uid) {
        throw new Error('Bạn cần đăng nhập để gửi phiếu khảo sát.');
      }
      const db = ensureDb();
      const survey = db.surveys.find((s) => s.id === surveyId);
      if (!survey) {
        throw new Error('Đợt khảo sát không tồn tại.');
      }
      if (survey.status !== 'open') {
        throw new Error('Đợt khảo sát này đã đóng, không thể tiếp nhận thêm phản hồi.');
      }

      const responseId = buildResponseId(surveyId, user.uid);
      const duplicate = db.responses.find(
        (r) => r.id === responseId || (r.surveyId === surveyId && r.uid === user.uid)
      );
      if (duplicate) {
        throw new Error(
          'Bạn đã hoàn thành đợt khảo sát này. Mỗi tài khoản chỉ được trả lời 1 lần cho mỗi khảo sát.'
        );
      }

      const questions = db.questions
        .filter((q) => q.surveyId === surveyId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      const { isValid, errors } = validateSurveySubmission(questions, answers);
      if (!isValid) {
        const firstMsg = Object.values(errors)[0] || 'Vui lòng hoàn thành đầy đủ các câu hỏi bắt buộc.';
        const err = new Error(firstMsg);
        err.fieldErrors = errors;
        throw err;
      }

      const record = {
        id: responseId,
        surveyId,
        uid: user.uid,
        userEmail: user.email || '',
        userName: user.displayName || 'Sinh viên',
        studentId: user.studentId || '',
        answers: { ...answers },
        submittedAt: new Date().toISOString(),
      };

      db.responses.push(record);
      saveDb(db);
      return record;
    },

    // ===== CHỨC NĂNG 7: SAO LƯU & PHỤC HỒI =====
    async exportBackup() {
      const db = ensureDb();
      return {
        metadata: {
          app: 'TVU Survey - Website Khảo sát Ý kiến Sinh viên',
          version: '1.0.0',
          exportedAt: new Date().toISOString(),
          mode: 'local-demo',
          counts: {
            users: db.users.length,
            surveys: db.surveys.length,
            questions: db.questions.length,
            responses: db.responses.length,
          },
        },
        collections: {
          users: db.users,
          surveys: db.surveys,
          questions: db.questions,
          responses: db.responses,
        },
      };
    },

    async restoreBackup(payload) {
      const check = validateBackupPayload(payload);
      if (!check.valid) {
        throw new Error(check.errors.join(' '));
      }
      const nextDb = {
        users: JSON.parse(JSON.stringify(payload.collections.users)),
        surveys: JSON.parse(JSON.stringify(payload.collections.surveys)),
        questions: JSON.parse(JSON.stringify(payload.collections.questions)),
        responses: payload.collections.responses.map((r) => ({
          ...JSON.parse(JSON.stringify(r)),
          id: buildResponseId(r.surveyId, r.uid),
        })),
      };
      saveDb(nextDb);
      return check.summary;
    },

    async resetToSeed() {
      const seeded = loadSeedCollections();
      saveDb(seeded);
      return {
        users: seeded.users.length,
        surveys: seeded.surveys.length,
        questions: seeded.questions.length,
        responses: seeded.responses.length,
      };
    },
  };
}
