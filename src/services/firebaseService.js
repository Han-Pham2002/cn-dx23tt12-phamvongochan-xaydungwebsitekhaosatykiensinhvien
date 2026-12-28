import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase.js';
import { getDefaultSeedData } from '../data/seedData.js';
import { buildResponseId, generateId } from '../utils/formatters.js';
import {
  validateBackupPayload,
  validateSurveySubmission,
} from '../utils/surveyStats.js';

async function loadUserProfile(firebaseUser) {
  if (!firebaseUser) return null;
  const userRef = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(userRef);
  if (snap.exists()) {
    return { uid: firebaseUser.uid, ...snap.data() };
  }
  const email = (firebaseUser.email || '').toLowerCase();
  const profile = {
    uid: firebaseUser.uid,
    email,
    displayName: firebaseUser.displayName || email.split('@')[0] || 'Sinh viên',
    studentId: '',
    className: 'DX23TT12',
    role: email === 'admin@tvu.edu.vn' ? 'admin' : 'student',
    createdAt: new Date().toISOString(),
  };
  await setDoc(userRef, profile);
  return profile;
}

async function commitInChunks(operations) {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = operations.slice(i, i + CHUNK_SIZE);
    for (const op of slice) {
      if (op.type === 'set') {
        batch.set(op.ref, op.data);
      } else if (op.type === 'delete') {
        batch.delete(op.ref);
      } else if (op.type === 'update') {
        batch.update(op.ref, op.data);
      }
    }
    await batch.commit();
  }
}

export function createFirebaseService() {
  return {
    mode: 'firebase',

    async getCurrentUser() {
      return loadUserProfile(auth.currentUser);
    },

    onAuthChange(callback) {
      return onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          callback(null);
          return;
        }
        try {
          const profile = await loadUserProfile(fbUser);
          callback(profile);
        } catch {
          callback({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || 'Người dùng',
            role: 'student',
          });
        }
      });
    },

    async login(email, password) {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return loadUserProfile(cred.user);
    },

    async quickLogin() {
      throw new Error(
        'Đăng nhập nhanh 1-click chỉ dành cho chế độ Demo Cục Bộ. Ở chế độ Firebase thật, vui lòng nhập Email và Mật khẩu đã đăng ký.'
      );
    },

    async register({ email, password, displayName, studentId = '', className = '' }) {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName?.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      const normalized = email.trim().toLowerCase();
      const profile = {
        uid: cred.user.uid,
        email: normalized,
        displayName: displayName.trim(),
        studentId: studentId.trim(),
        className: className.trim() || 'DX23TT12',
        role: normalized === 'admin@tvu.edu.vn' ? 'admin' : 'student',
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), profile);
      return profile;
    },

    async logout() {
      await signOut(auth);
    },

    async listUsers() {
      const snap = await getDocs(collection(db, 'users'));
      return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
    },

    // ===== CHỨC NĂNG 1: QUẢN LÝ ĐỢT KHẢO SÁT =====
    async listSurveys() {
      const snap = await getDocs(collection(db, 'surveys'));
      return snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    },

    async createSurvey(data, currentUser) {
      const now = new Date().toISOString();
      const id = generateId('survey');
      const survey = {
        id,
        title: String(data.title || '').trim(),
        description: String(data.description || '').trim(),
        category: String(data.category || 'Khảo sát chung').trim(),
        startDate: data.startDate || now.slice(0, 10),
        endDate: data.endDate || now.slice(0, 10),
        status: data.status === 'closed' ? 'closed' : 'open',
        createdBy: currentUser?.uid || 'admin',
        createdAt: now,
        updatedAt: now,
      };
      if (!survey.title) throw new Error('Tiêu đề đợt khảo sát không được để trống.');
      await setDoc(doc(db, 'surveys', id), survey);
      return survey;
    },

    async updateSurvey(surveyId, updates) {
      const ref = doc(db, 'surveys', surveyId);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Không tìm thấy đợt khảo sát.');
      const next = {
        ...snap.data(),
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      await updateDoc(ref, next);
      return { id: surveyId, ...next };
    },

    async toggleSurveyStatus(surveyId) {
      const ref = doc(db, 'surveys', surveyId);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Không tìm thấy đợt khảo sát.');
      const nextStatus = snap.data().status === 'open' ? 'closed' : 'open';
      return this.updateSurvey(surveyId, { status: nextStatus });
    },

    async deleteSurvey(surveyId) {
      const ops = [{ type: 'delete', ref: doc(db, 'surveys', surveyId) }];
      const qSnap = await getDocs(query(collection(db, 'questions'), where('surveyId', '==', surveyId)));
      qSnap.forEach((d) => ops.push({ type: 'delete', ref: d.ref }));
      const rSnap = await getDocs(query(collection(db, 'responses'), where('surveyId', '==', surveyId)));
      rSnap.forEach((d) => ops.push({ type: 'delete', ref: d.ref }));
      await commitInChunks(ops);
    },

    // ===== CHỨC NĂNG 2: QUẢN LÝ CÂU HỎI & PHƯƠNG ÁN TRẢ LỜI =====
    async listAllQuestions() {
      const snap = await getDocs(collection(db, 'questions'));
      return snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    },

    async listQuestions(surveyId) {
      const snap = await getDocs(query(collection(db, 'questions'), where('surveyId', '==', surveyId)));
      return snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    },

    async createQuestion(data) {
      const text = String(data.text || '').trim();
      if (!text) throw new Error('Nội dung câu hỏi không được để trống.');
      const type = ['single', 'multiple', 'text'].includes(data.type) ? data.type : 'single';
      const cleanedOptions =
        type === 'text'
          ? []
          : (data.options || [])
              .map((opt, i) => ({
                id: opt.id || `opt_${i + 1}`,
                label: String(opt.label || '').trim(),
              }))
              .filter((o) => o.label.length > 0);
      if (type !== 'text' && cleanedOptions.length < 2) {
        throw new Error('Câu hỏi trắc nghiệm cần ít nhất 2 phương án trả lời.');
      }
      const existing = await this.listQuestions(data.surveyId);
      const maxOrder = existing.reduce((max, q) => Math.max(max, q.order ?? 0), 0);
      const id = generateId('q');
      const question = {
        id,
        surveyId: data.surveyId,
        order: maxOrder + 1,
        text,
        type,
        required: Boolean(data.required),
        options: cleanedOptions,
      };
      await setDoc(doc(db, 'questions', id), question);
      return question;
    },

    async updateQuestion(questionId, data) {
      const ref = doc(db, 'questions', questionId);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Không tìm thấy câu hỏi.');
      const current = snap.data();
      const type = ['single', 'multiple', 'text'].includes(data.type) ? data.type : current.type;
      const cleanedOptions =
        type === 'text'
          ? []
          : (data.options ?? current.options)
              .map((opt, i) => ({
                id: opt.id || `opt_${i + 1}`,
                label: String(opt.label || '').trim(),
              }))
              .filter((o) => o.label.length > 0);
      if (type !== 'text' && cleanedOptions.length < 2) {
        throw new Error('Câu hỏi trắc nghiệm cần ít nhất 2 phương án trả lời.');
      }
      const next = {
        ...current,
        text: String(data.text ?? current.text).trim(),
        type,
        required: data.required !== undefined ? Boolean(data.required) : current.required,
        options: cleanedOptions,
      };
      await updateDoc(ref, next);
      return { id: questionId, ...next };
    },

    async deleteQuestion(questionId) {
      await deleteDoc(doc(db, 'questions', questionId));
    },

    async reorderQuestion(surveyId, questionId, direction) {
      const list = await this.listQuestions(surveyId);
      const idx = list.findIndex((q) => q.id === questionId);
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return list;
      const [moved] = list.splice(idx, 1);
      list.splice(targetIdx, 0, moved);
      const ops = list.map((q, i) => {
        q.order = i + 1;
        return {
          type: 'update',
          ref: doc(db, 'questions', q.id),
          data: { order: i + 1 },
        };
      });
      await commitInChunks(ops);
      return list;
    },

    // ===== CHỨC NĂNG 3 & 4: LÀM KHẢO SÁT & CHẶN GỬI TRÙNG =====
    async listAllResponses() {
      const snap = await getDocs(collection(db, 'responses'));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },

    async listResponses(surveyId) {
      const snap = await getDocs(query(collection(db, 'responses'), where('surveyId', '==', surveyId)));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },

    async getUserResponses(uid) {
      const snap = await getDocs(query(collection(db, 'responses'), where('uid', '==', uid)));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },

    async getUserResponse(surveyId, uid) {
      const compositeId = buildResponseId(surveyId, uid);
      const snap = await getDoc(doc(db, 'responses', compositeId));
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    },

    async submitResponse({ surveyId, user, answers }) {
      if (!user?.uid) throw new Error('Bạn cần đăng nhập để gửi phiếu khảo sát.');
      const surveySnap = await getDoc(doc(db, 'surveys', surveyId));
      if (!surveySnap.exists()) throw new Error('Đợt khảo sát không tồn tại.');
      if (surveySnap.data().status !== 'open') {
        throw new Error('Đợt khảo sát này đã đóng, không thể tiếp nhận thêm phản hồi.');
      }

      const responseId = buildResponseId(surveyId, user.uid);
      const responseRef = doc(db, 'responses', responseId);
      const existingSnap = await getDoc(responseRef);
      if (existingSnap.exists()) {
        throw new Error(
          'Bạn đã hoàn thành đợt khảo sát này. Mỗi tài khoản chỉ được trả lời 1 lần cho mỗi khảo sát.'
        );
      }

      const questions = await this.listQuestions(surveyId);
      const { isValid, errors } = validateSurveySubmission(questions, answers);
      if (!isValid) {
        const err = new Error(Object.values(errors)[0] || 'Vui lòng hoàn thành các câu hỏi bắt buộc.');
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

      await setDoc(responseRef, record);
      return record;
    },

    // ===== CHỨC NĂNG 7: SAO LƯU & PHỤC HỒI FIRESTORE =====
    async exportBackup() {
      const [users, surveys, questions, responses] = await Promise.all([
        this.listUsers(),
        this.listSurveys(),
        this.listAllQuestions(),
        this.listAllResponses(),
      ]);
      return {
        metadata: {
          app: 'TVU Survey - Website Khảo sát Ý kiến Sinh viên',
          version: '1.0.0',
          exportedAt: new Date().toISOString(),
          mode: 'firebase-firestore',
          counts: {
            users: users.length,
            surveys: surveys.length,
            questions: questions.length,
            responses: responses.length,
          },
        },
        collections: { users, surveys, questions, responses },
      };
    },

    async restoreBackup(payload) {
      const check = validateBackupPayload(payload);
      if (!check.valid) throw new Error(check.errors.join(' '));

      const ops = [];
      for (const u of payload.collections.users) {
        ops.push({ type: 'set', ref: doc(db, 'users', u.uid), data: u });
      }
      for (const s of payload.collections.surveys) {
        ops.push({ type: 'set', ref: doc(db, 'surveys', s.id), data: s });
      }
      for (const q of payload.collections.questions) {
        ops.push({ type: 'set', ref: doc(db, 'questions', q.id), data: q });
      }
      for (const r of payload.collections.responses) {
        const rid = buildResponseId(r.surveyId, r.uid);
        ops.push({ type: 'set', ref: doc(db, 'responses', rid), data: { ...r, id: rid } });
      }
      await commitInChunks(ops);
      return check.summary;
    },

    async resetToSeed() {
      const seed = getDefaultSeedData();
      const summary = await this.restoreBackup(seed);
      return summary.counts;
    },
  };
}
