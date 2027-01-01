import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { createLocalService } from '../src/services/localService.js';
import { buildResponseId } from '../src/utils/formatters.js';
import {
  aggregateQuestionStats,
  aggregateSurveyStats,
  validateBackupPayload,
  validateSurveySubmission,
} from '../src/utils/surveyStats.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const seedFilePath = resolve(__dirname, '../setup/seed-data.json');
const rawSeed = JSON.parse(readFileSync(seedFilePath, 'utf8'));

function getSeedClone() {
  return JSON.parse(JSON.stringify(rawSeed));
}

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('1. Tổng hợp câu hỏi chọn 1 phương án thống nhất với scr/ket-qua.mjs', () => {
  const question = {
    id: 'q1',
    surveyId: 's1',
    type: 'single',
    required: true,
    text: 'Khung giờ tư vấn phù hợp?',
    options: [
      { id: 'Sáng', label: 'Buổi sáng' },
      { id: 'Chiều', label: 'Buổi chiều' },
      { id: 'Tối', label: 'Buổi tối' },
    ],
  };

  const responses = [
    { id: 's1_u1', surveyId: 's1', uid: 'u1', answers: { q1: 'Chiều' } },
    { id: 's1_u2', surveyId: 's1', uid: 'u2', answers: { q1: 'Sáng' } },
    { id: 's1_u3', surveyId: 's1', uid: 'u3', answers: { q1: null } },
    { id: 's1_u4', surveyId: 's1', uid: 'u4', answers: { q1: 'Chiều' } },
    { id: 's1_u5', surveyId: 's1', uid: 'u5', answers: { q1: 'Khác' } },
  ];

  const stat = aggregateQuestionStats(question, responses);
  assert.equal(stat.totalResponses, 5);
  assert.equal(stat.totalAnswered, 3);
  assert.deepEqual(
    stat.rows.map((r) => ({ id: r.optionId, count: r.count, percent: r.percent })),
    [
      { id: 'Sáng', count: 1, percent: 33.3 },
      { id: 'Chiều', count: 2, percent: 66.7 },
      { id: 'Tối', count: 0, percent: 0 },
    ]
  );
});

test('2. Tổng hợp câu hỏi chọn nhiều phương án và câu hỏi góp ý mở', () => {
  const multiQuestion = {
    id: 'qm',
    surveyId: 's1',
    type: 'multiple',
    required: true,
    text: 'Chọn hạng mục cần nâng cấp',
    options: [
      { id: 'wifi', label: 'Wi-Fi' },
      { id: 'pc', label: 'Máy tính' },
      { id: 'ac', label: 'Điều hòa' },
    ],
  };

  const textQuestion = {
    id: 'qt',
    surveyId: 's1',
    type: 'text',
    required: false,
    text: 'Ý kiến góp ý thêm',
    options: [],
  };

  const responses = [
    {
      id: 's1_u1',
      surveyId: 's1',
      uid: 'u1',
      userName: 'SV 1',
      answers: { qm: ['wifi', 'wifi', 'pc'], qt: 'Tăng băng thông Wi-Fi' },
    },
    {
      id: 's1_u2',
      surveyId: 's1',
      uid: 'u2',
      userName: 'SV 2',
      answers: { qm: ['wifi'], qt: '   ' },
    },
  ];

  const mStat = aggregateQuestionStats(multiQuestion, responses);
  assert.equal(mStat.totalAnswered, 2);
  assert.equal(mStat.totalSelections, 3);
  assert.equal(mStat.rows[0].count, 2);
  assert.equal(mStat.rows[0].percent, 100);
  assert.equal(mStat.rows[1].count, 1);
  assert.equal(mStat.rows[1].percent, 50);
  assert.equal(mStat.rows[2].count, 0);
  assert.equal(mStat.rows[2].percent, 0);

  const tStat = aggregateQuestionStats(textQuestion, responses);
  assert.equal(tStat.totalAnswered, 1);
  assert.equal(tStat.textResponses[0].text, 'Tăng băng thông Wi-Fi');
});

test('3. Tổng hợp toàn bộ đợt khảo sát mẫu trên seed-data.json', () => {
  const survey = rawSeed.collections.surveys.find((s) => s.id === 'survey_giang_day');
  const stats = aggregateSurveyStats(
    survey,
    rawSeed.collections.questions,
    rawSeed.collections.responses
  );
  assert.equal(stats.totalResponses, 10);
  assert.equal(stats.totalQuestions, 4);
  assert.equal(stats.questionStats[0].rows[0].count, 5); // Rất hài lòng: 5/10 = 50%
  assert.equal(stats.questionStats[0].rows[0].percent, 50);
});

test('4. Kiểm tra hợp lệ câu hỏi bắt buộc trước khi nộp bài', () => {
  const questions = rawSeed.collections.questions.filter(
    (q) => q.surveyId === 'survey_co_so_vat_chat'
  );
  const invalid = validateSurveySubmission(questions, { q_csvc_1: 'opt_1' });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.q_csvc_2);
  assert.ok(invalid.errors.q_csvc_3);

  const valid = validateSurveySubmission(questions, {
    q_csvc_1: 'opt_1',
    q_csvc_2: ['opt_1', 'opt_3'],
    q_csvc_3: 'opt_2',
    q_csvc_4: '',
  });
  assert.equal(valid.isValid, true);
});

test('5. Chặn gửi trùng theo cặp khóa (surveyId, uid) và chặn khảo sát đã đóng', async () => {
  const service = createLocalService(createMockStorage(), getSeedClone);
  const sv01 = await service.quickLogin('sv01@tvu.edu.vn');
  const sv02 = await service.quickLogin('sv02@tvu.edu.vn');

  // sv01 chưa trả lời survey_co_so_vat_chat -> lần 1 thành công
  const first = await service.submitResponse({
    surveyId: 'survey_co_so_vat_chat',
    user: sv01,
    answers: {
      q_csvc_1: 'opt_1',
      q_csvc_2: ['opt_1', 'opt_3'],
      q_csvc_3: 'opt_2',
      q_csvc_4: 'Phòng máy tốt.',
    },
  });
  assert.equal(first.id, buildResponseId('survey_co_so_vat_chat', sv01.uid));

  // sv01 gửi lại lần 2 cho cùng đợt khảo sát -> phải bị chặn
  await assert.rejects(
    () =>
      service.submitResponse({
        surveyId: 'survey_co_so_vat_chat',
        user: sv01,
        answers: {
          q_csvc_1: 'opt_2',
          q_csvc_2: ['opt_1'],
          q_csvc_3: 'opt_2',
        },
      }),
    /chỉ được trả lời 1 lần/
  );

  // sv02 (tài khoản khác) vẫn có thể gửi phiếu hợp lệ
  const secondUserRes = await service.submitResponse({
    surveyId: 'survey_co_so_vat_chat',
    user: sv02,
    answers: {
      q_csvc_1: 'opt_2',
      q_csvc_2: ['opt_2'],
      q_csvc_3: 'opt_3',
    },
  });
  assert.equal(secondUserRes.id, buildResponseId('survey_co_so_vat_chat', sv02.uid));

  // Gửi vào đợt khảo sát đã đóng (survey_thu_vien) -> phải bị chặn
  await assert.rejects(
    () =>
      service.submitResponse({
        surveyId: 'survey_thu_vien',
        user: { uid: 'sv_moi', email: 'svmoi@tvu.edu.vn', displayName: 'SV Mới' },
        answers: { q_tv_1: 'opt_1', q_tv_2: ['opt_1'] },
      }),
    /đã đóng/
  );
});

test('6. Sao lưu JSON, kiểm tra tính hợp lệ và phục hồi toàn bộ CSDL', async () => {
  const service = createLocalService(createMockStorage(), getSeedClone);

  // Xuất bản sao lưu ban đầu
  const backup = await service.exportBackup();
  const check = validateBackupPayload(backup);
  assert.equal(check.valid, true);
  assert.equal(check.summary.counts.surveys, 4);
  assert.equal(check.summary.counts.responses, 33);

  // Kiểm tra phát hiện file backup lỗi / trùng lặp phản hồi
  const badMissing = validateBackupPayload({ collections: { surveys: [] } });
  assert.equal(badMissing.valid, false);

  const dupPayload = getSeedClone();
  dupPayload.collections.responses.push({ ...dupPayload.collections.responses[0] });
  const badDup = validateBackupPayload(dupPayload);
  assert.equal(badDup.valid, false);
  assert.match(badDup.errors[0], /trùng lặp/);

  // Xóa 1 đợt khảo sát rồi phục hồi lại từ bản sao lưu
  await service.deleteSurvey('survey_giang_day');
  assert.equal((await service.listSurveys()).length, 3);

  const restored = await service.restoreBackup(backup);
  assert.equal(restored.counts.surveys, 4);
  assert.equal((await service.listSurveys()).length, 4);
  assert.equal((await service.listAllResponses()).length, 33);
});
