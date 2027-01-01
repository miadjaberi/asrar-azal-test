const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const modalSource = fs.readFileSync(path.join(root, 'asrar-modals.js'), 'utf8');
const adminSource = fs.readFileSync(path.join(root, 'asrar-modal-admin.js'), 'utf8');

test('modal form labels are explicitly associated with their controls', () => {
  const labels = [...modalSource.matchAll(/<label\\b([^>]*)>([\\s\\S]*?)<\\/label>/g)];
  const unassociated = labels.filter((match) => !/\\bfor=/.test(match[1])).map((match) => match[2].replace(/\\\\n/g, ' ').trim());
  assert.deepEqual(unassociated.sort(), [
    '👥 نوع محاسبه:',
    '⚧ جنسیت:',
    '📅 روز هفته (خودکار از تاریخ و ساعت گوشی):'
  ].sort());

  const refs = [...modalSource.matchAll(/\\bfor=\\\\\"([^"\\\\]+)\\\\\"/g)].map((match) => match[1]);
  const ids = new Set([...modalSource.matchAll(/\\bid=\\\\\"([^"\\\\]+)\\\\\"/g)].map((match) => match[1]));
  assert.ok(refs.length >= 70, 'expected explicit label/control associations');
  assert.ok(refs.every((id) => ids.has(id)), 'every label for= must point to an existing control id');
  assert.match(modalSource, /role=\\\\\"group\\\\\" aria-label=\\\\\"جنسیت\\\\\"/);
  assert.match(modalSource, /role=\\\\\"group\\\\\" aria-label=\\\\\"نوع محاسبه\\\\\"/);
  assert.match(modalSource, /role=\\\\\"status\\\\\" aria-label=\\\\\"روز هفته\\\\\"/);
});

test('modal editor controls expose accessible names', () => {
  for (const label of [
    'انتخاب سؤال قرعه موکلین', 'انتخاب خانه مکاشفه', 'انتخاب شماره اسماء',
    'برچسب فیلد', 'راهنمای فیلد', 'گزینه‌های فیلد',
    'متن دکمه', 'متن گزینه', 'عنوان مودال', 'زیرعنوان مودال',
    'متن راهنمای مودال', 'تصویر مودال'
  ]) {
    assert.ok(adminSource.includes('aria-label="' + label) || adminSource.includes('aria-label=\\\\\"' + label), 'missing accessible name: ' + label);
  }
});
