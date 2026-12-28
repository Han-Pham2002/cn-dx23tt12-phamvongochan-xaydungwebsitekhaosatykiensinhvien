/**
 * Tạo khóa định danh phản hồi duy nhất theo cặp (surveyId, uid)
 * nhằm bảo đảm mỗi tài khoản chỉ gửi 1 lần cho mỗi đợt khảo sát.
 */
export function buildResponseId(surveyId, uid) {
  if (!surveyId || !uid) {
    throw new Error('Thiếu mã đợt khảo sát hoặc mã tài khoản người dùng.');
  }
  return `${surveyId}_${uid}`;
}

export function formatDateVN(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeVN(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function generateId(prefix = 'id') {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function getQuestionTypeLabel(type) {
  switch (type) {
    case 'single':
      return 'Chọn 1 phương án';
    case 'multiple':
      return 'Chọn nhiều phương án';
    case 'text':
      return 'Ý kiến góp ý mở';
    default:
      return type;
  }
}

export function getSurveyStatusLabel(status) {
  return status === 'open' ? 'Đang mở' : 'Đã đóng';
}
