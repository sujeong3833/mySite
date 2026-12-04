'use strict';

const storageKey = 'saha-certification-study-v1';
const target = 3;
const byId = (id) => document.getElementById(id);

const goalStart = byId('goal-start');
const examInput = byId('exam');
const studyDate = byId('study-date');
const questionsInput = byId('questions');
const reviewDate = byId('review-date');
const recordForm = byId('record-form');
const status = byId('status');

let state = { goalStart: '', records: [] };
let editingId = null;

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) state = JSON.parse(saved);
} catch {
  status.textContent = '저장된 정보를 불러올 수 없습니다.';
}

function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0')).join('-');
}

function goalEnd(start) {
  const date = new Date(start + 'T12:00:00');
  date.setDate(date.getDate() + 27);
  return localDate(date);
}

function save(nextState, message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(nextState));
  } catch {
    status.textContent = '브라우저에 저장할 수 없습니다.';
    return false;
  }
  state = nextState;
  status.textContent = message;
  render();
  return true;
}

function addRow(list, title, detail, buttonText, action) {
  const row = document.createElement('li');
  const copy = document.createElement('div');
  const heading = document.createElement('strong');
  const description = document.createElement('p');
  const button = document.createElement('button');

  heading.textContent = title;
  description.textContent = detail;
  description.className = 'hint';
  button.type = 'button';
  button.className = 'secondary';
  button.textContent = buttonText;
  button.setAttribute('aria-label', title + ' ' + buttonText);
  button.addEventListener('click', action);
  copy.append(heading, description);
  row.append(copy, button);
  list.append(row);
  return button;
}

function render() {
  const today = localDate();
  const start = state.goalStart;
  const end = start ? goalEnd(start) : '';
  const completed = state.records.filter((record) =>
    record.studyDate <= today && (!start || (record.studyDate >= start && record.studyDate <= end))
  );
  byId('progress').textContent = completed.length + ' / ' + target + '회';
  byId('goal-summary').textContent = start ? start + ' ~ ' + end : '시작일을 저장하면 4주 목표 기간이 표시됩니다.';

  const reviews = byId('review-list');
  reviews.replaceChildren();
  let reviewCount = 0;
  const scheduled = state.records.filter((record) => record.reviewDate && record.reviewDate <= today)
    .sort((a, b) => a.reviewDate.localeCompare(b.reviewDate));
  for (const record of scheduled) {
    for (const question of record.questions.filter((item) => !item.done)) {
      reviewCount++;
      addRow(reviews, record.exam + ' · ' + question.number + '번', '복습 예정일 ' + record.reviewDate,
        '복습 완료', () => completeReview(record.id, question.number));
    }
  }
  byId('review-empty').hidden = reviewCount > 0;

  const history = byId('history');
  history.replaceChildren();
  byId('history-empty').hidden = state.records.length > 0;
  const sorted = [...state.records].sort((a, b) => b.studyDate.localeCompare(a.studyDate));
  for (const record of sorted) {
    const questions = record.questions.map(({ number, done }) => number + '번' + (done ? ' (복습 완료)' : ''));
    const details = ['학습 ' + record.studyDate];
    if (questions.length) details.push('틀린 문제 ' + questions.join(', '), '복습 예정일 ' + record.reviewDate);
    addRow(history, record.exam, details.join(' · '), '수정', () => editRecord(record));
  }
}

function completeReview(id, number) {
  const focusedIndex = Array.from(byId('review-list').querySelectorAll('button')).indexOf(document.activeElement);
  const records = state.records.map((record) => record.id !== id ? record : {
    ...record,
    questions: record.questions.map((question) =>
      question.number === number ? { ...question, done: true } : question)
  });
  if (save({ ...state, records }, number + '번 문제의 복습을 완료했습니다.')) {
    const buttons = byId('review-list').querySelectorAll('button');
    (buttons[Math.min(focusedIndex, buttons.length - 1)] || goalStart).focus();
  }
}

function editRecord(record) {
  editingId = record.id;
  examInput.value = record.exam;
  studyDate.value = record.studyDate;
  questionsInput.value = record.questions.map(({ number }) => number).join(', ');
  reviewDate.value = record.reviewDate;
  byId('save-record').textContent = '수정 저장';
  byId('cancel-edit').hidden = false;
  examInput.focus();
}

function resetRecordForm() {
  editingId = null;
  recordForm.reset();
  studyDate.value = localDate();
  byId('save-record').textContent = '기록 추가';
  byId('cancel-edit').hidden = true;
}

byId('goal-form').addEventListener('submit', (event) => {
  event.preventDefault();
  save({ ...state, goalStart: goalStart.value }, '학습 목표를 저장했습니다.');
});

byId('cancel-edit').addEventListener('click', () => {
  resetRecordForm();
  examInput.focus();
});

recordForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const exam = examInput.value.trim().replace(/\s+/g, ' ');
  if (!exam) {
    status.textContent = '기출 회차를 입력해 주세요.';
    examInput.focus();
    return;
  }
  if (state.records.some((record) => record.id !== editingId &&
      record.exam.replace(/\s/g, '').toLowerCase() === exam.replace(/\s/g, '').toLowerCase())) {
    status.textContent = '이미 등록한 회차입니다. 저장된 기록에서 수정할 수 있습니다.';
    examInput.focus();
    return;
  }

  const tokens = questionsInput.value.trim().split(/[\s,]+/).filter(Boolean);
  if (tokens.some((token) => !/^\d+$/.test(token) || !Number.isSafeInteger(Number(token)) || Number(token) < 1)) {
    status.textContent = '틀린 문제 번호는 양의 정수로 입력해 주세요.';
    questionsInput.focus();
    return;
  }
  if (tokens.length && !reviewDate.value) {
    status.textContent = '복습 예정일을 선택해 주세요.';
    reviewDate.focus();
    return;
  }
  const previous = state.records.find((record) => record.id === editingId);
  const completed = new Set(previous?.questions.filter((question) => question.done).map((question) => question.number));
  const numbers = [...new Set(tokens.map(Number))].sort((a, b) => a - b);
  const record = {
    id: editingId ?? crypto.randomUUID(),
    exam,
    studyDate: studyDate.value,
    reviewDate: numbers.length ? reviewDate.value : '',
    questions: numbers.map((number) => ({ number, done: completed.has(number) }))
  };
  const records = previous ? state.records.map((item) => item.id === record.id ? record : item) :
    [...state.records, record];
  if (save({ ...state, records }, '학습 기록을 저장했습니다.')) resetRecordForm();
});

goalStart.value = state.goalStart || localDate();
resetRecordForm();
render();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) render();
});
