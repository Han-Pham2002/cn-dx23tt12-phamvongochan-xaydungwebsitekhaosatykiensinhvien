import { tongHopLuaChon } from '../../scr/ket-qua.mjs';

/**
 * Tổng hợp kết quả cho một câu hỏi dựa trên danh sách phản hồi của đợt khảo sát.
 * - Câu hỏi 'single': sử dụng trực tiếp hàm tongHopLuaChon từ scr/ket-qua.mjs
 *   để bảo đảm thống nhất tuyệt đối logic tính lượt chọn và tỷ lệ % (làm tròn 1 chữ số thập phân).
 * - Câu hỏi 'multiple': đếm lượt chọn cho từng phương án và tính % trên tổng số phiếu hợp lệ có trả lời câu hỏi này.
 * - Câu hỏi 'text': tổng hợp danh sách các ý kiến góp ý không rỗng.
 */
export function aggregateQuestionStats(question, responses = []) {
  const safeResponses = Array.isArray(responses) ? responses : [];
  const options = Array.isArray(question.options) ? question.options : [];

  if (question.type === 'single') {
    const optionIds = options.map((opt) => opt.id);
    const labelById = new Map(options.map((opt) => [opt.id, opt.label]));
    const rawAnswers = safeResponses.map((r) => r?.answers?.[question.id] ?? null);
    const summary = tongHopLuaChon(optionIds, rawAnswers);

    const totalAnswered = summary.reduce((sum, row) => sum + row.luotChon, 0);

    return {
      questionId: question.id,
      questionText: question.text,
      type: 'single',
      required: Boolean(question.required),
      totalResponses: safeResponses.length,
      totalAnswered,
      rows: summary.map((row) => ({
        optionId: row.ma,
        label: labelById.get(row.ma) || row.ma,
        count: row.luotChon,
        percent: row.phanTram,
      })),
      textResponses: [],
    };
  }

  if (question.type === 'multiple') {
    const countMap = new Map(options.map((opt) => [opt.id, 0]));
    if (countMap.size !== options.length) {
      throw new Error('Mã phương án bị trùng.');
    }

    let validRespondents = 0;
    let totalSelections = 0;

    for (const res of safeResponses) {
      const val = res?.answers?.[question.id];
      if (!Array.isArray(val) || val.length === 0) continue;
      // Loại bỏ trùng lặp trong cùng 1 phiếu để tránh tính 2 lần cho 1 sinh viên
      const uniqueValid = [...new Set(val)].filter((id) => countMap.has(id));
      if (uniqueValid.length === 0) continue;
      validRespondents += 1;
      for (const id of uniqueValid) {
        countMap.set(id, countMap.get(id) + 1);
        totalSelections += 1;
      }
    }

    return {
      questionId: question.id,
      questionText: question.text,
      type: 'multiple',
      required: Boolean(question.required),
      totalResponses: safeResponses.length,
      totalAnswered: validRespondents,
      totalSelections,
      rows: options.map((opt) => {
        const count = countMap.get(opt.id) || 0;
        const percent = validRespondents
          ? Math.round((count * 1000) / validRespondents) / 10
          : 0;
        return {
          optionId: opt.id,
          label: opt.label,
          count,
          percent,
        };
      }),
      textResponses: [],
    };
  }

  // type === 'text'
  const textResponses = [];
  for (const res of safeResponses) {
    const raw = res?.answers?.[question.id];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      textResponses.push({
        id: `${res.id}_${question.id}`,
        text: raw.trim(),
        userName: res.userName || 'Sinh viên',
        studentId: res.studentId || '',
        submittedAt: res.submittedAt || '',
      });
    }
  }

  return {
    questionId: question.id,
    questionText: question.text,
    type: 'text',
    required: Boolean(question.required),
    totalResponses: safeResponses.length,
    totalAnswered: textResponses.length,
    rows: [],
    textResponses,
  };
}

/**
 * Tổng hợp toàn bộ thống kê cho một đợt khảo sát.
 */
export function aggregateSurveyStats(survey, questions = [], responses = []) {
  const sortedQuestions = [...questions]
    .filter((q) => q.surveyId === survey.id)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const surveyResponses = responses.filter((r) => r.surveyId === survey.id);

  return {
    survey,
    totalResponses: surveyResponses.length,
    totalQuestions: sortedQuestions.length,
    questionStats: sortedQuestions.map((q) => aggregateQuestionStats(q, surveyResponses)),
  };
}

/**
 * Kiểm tra hợp lệ câu trả lời trước khi nộp bài khảo sát.
 */
export function validateSurveySubmission(questions = [], answers = {}) {
  const errors = {};
  for (const q of questions) {
    if (!q.required) continue;
    const val = answers[q.id];
    if (q.type === 'single') {
      const validIds = new Set((q.options || []).map((o) => o.id));
      if (!val || !validIds.has(val)) {
        errors[q.id] = 'Vui lòng chọn một phương án cho câu hỏi bắt buộc này.';
      }
    } else if (q.type === 'multiple') {
      const validIds = new Set((q.options || []).map((o) => o.id));
      if (!Array.isArray(val) || !val.some((id) => validIds.has(id))) {
        errors[q.id] = 'Vui lòng chọn ít nhất một phương án cho câu hỏi bắt buộc này.';
      }
    } else if (q.type === 'text') {
      if (typeof val !== 'string' || val.trim().length === 0) {
        errors[q.id] = 'Vui lòng nhập nội dung cho câu hỏi bắt buộc này.';
      }
    }
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Kiểm tra cấu trúc và tính toàn vẹn của file JSON sao lưu trước khi phục hồi.
 */
export function validateBackupPayload(payload) {
  const errors = [];

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      errors: ['Dữ liệu sao lưu phải là một đối tượng JSON hợp lệ.'],
      summary: null,
    };
  }

  const collections = payload.collections;
  if (!collections || typeof collections !== 'object') {
    return {
      valid: false,
      errors: ['Thiếu trường "collections" chứa dữ liệu users, surveys, questions, responses.'],
      summary: null,
    };
  }

  const requiredCollections = ['users', 'surveys', 'questions', 'responses'];
  for (const name of requiredCollections) {
    if (!Array.isArray(collections[name])) {
      errors.push(`Collection "${name}" phải là một mảng (Array).`);
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, summary: null };
  }

  // Kiểm tra khóa chính cơ bản trong từng collection
  for (const [idx, u] of collections.users.entries()) {
    if (!u || typeof u.uid !== 'string' || !u.uid.trim() || typeof u.email !== 'string') {
      errors.push(`Bản ghi users[${idx}] thiếu trường "uid" hoặc "email" hợp lệ.`);
      break;
    }
  }

  const surveyIds = new Set();
  for (const [idx, s] of collections.surveys.entries()) {
    if (!s || typeof s.id !== 'string' || !s.id.trim() || typeof s.title !== 'string') {
      errors.push(`Bản ghi surveys[${idx}] thiếu trường "id" hoặc "title" hợp lệ.`);
      break;
    }
    if (surveyIds.has(s.id)) {
      errors.push(`Trùng mã đợt khảo sát "${s.id}" trong collection surveys.`);
      break;
    }
    surveyIds.add(s.id);
  }

  const questionIds = new Set();
  for (const [idx, q] of collections.questions.entries()) {
    if (!q || typeof q.id !== 'string' || !q.surveyId || typeof q.text !== 'string') {
      errors.push(`Bản ghi questions[${idx}] thiếu trường "id", "surveyId" hoặc "text".`);
      break;
    }
    if (!['single', 'multiple', 'text'].includes(q.type)) {
      errors.push(`Bản ghi questions[${idx}] có loại câu hỏi không hợp lệ ("${q.type}").`);
      break;
    }
    if (questionIds.has(q.id)) {
      errors.push(`Trùng mã câu hỏi "${q.id}" trong collection questions.`);
      break;
    }
    questionIds.add(q.id);
  }

  const responseKeys = new Set();
  for (const [idx, r] of collections.responses.entries()) {
    if (!r || !r.surveyId || !r.uid || typeof r.answers !== 'object') {
      errors.push(`Bản ghi responses[${idx}] thiếu "surveyId", "uid" hoặc "answers".`);
      break;
    }
    const compositeKey = `${r.surveyId}_${r.uid}`;
    if (responseKeys.has(compositeKey)) {
      errors.push(`Phát hiện phản hồi trùng lặp cho cặp (${r.surveyId}, ${r.uid}).`);
      break;
    }
    responseKeys.add(compositeKey);
  }

  if (errors.length > 0) {
    return { valid: false, errors, summary: null };
  }

  return {
    valid: true,
    errors: [],
    summary: {
      app: payload.metadata?.app || 'TVU Survey Backup',
      version: payload.metadata?.version || '1.0.0',
      exportedAt: payload.metadata?.exportedAt || null,
      counts: {
        users: collections.users.length,
        surveys: collections.surveys.length,
        questions: collections.questions.length,
        responses: collections.responses.length,
      },
    },
  };
}
