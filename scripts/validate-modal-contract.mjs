import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => readFileSync(path, 'utf8');
const app = read('app.js');
const engine = read('asrar-modal-engine.js');
const registry = read('asrar-modals.js');
const platform = read('asrar-platform.js');
const index = read('index.html');

const formsMatch = registry.match(/const forms\s*=\s*(\{[\s\S]*?\});\s*\n\s*window\.ASRAR_MODAL_MIDS/s);
const midsMatch = registry.match(/window\.ASRAR_MODAL_MIDS\s*=\s*(\[[\s\S]*?\]);/);
assert.ok(formsMatch && midsMatch, 'Modal registry must expose parsable forms and IDs.');
const forms = JSON.parse(formsMatch[1]);
const mids = JSON.parse(midsMatch[1]);
assert.equal(mids.length, 21, 'Expected 21 modal windows.');
assert.equal(Object.keys(forms).length, 21, 'Expected one form for every modal.');
for (let i = 0; i < 21; i++) assert.ok(forms[String(i)], 'Missing form index ' + i);

const actionText = app.match(/const actionCosts=\{([^}]+)\}/)?.[1];
assert.ok(actionText, 'Action-to-tariff mapping missing from app shell.');
const actionMap = Object.fromEntries([...actionText.matchAll(/([A-Za-z_$][\w$]*):'([^']+)'/g)].map(m => [m[1], m[2]]));
const handlers = [];
for (const [index, html] of Object.entries(forms)) {
  for (const button of html.matchAll(/<button\b[^>]*>/g)) {
    if (!/\bcalculate-btn\b/.test(button[0])) continue;
    const handler = button[0].match(/onclick=["']([A-Za-z_$][\w$]*)\s*\(/)?.[1];
    if (handler) handlers.push({ index, handler });
  }
}
for (const { index, handler } of handlers) {
  assert.ok(actionMap[handler], 'Unmapped paid action ' + handler + ' in form ' + index);
  assert.ok(engine.includes('function ' + handler + '(') || engine.includes('window.' + handler + '=') || registry.includes('window.' + handler + '='), 'Missing handler implementation: ' + handler);
}
const tariffKeys = new Set(Object.values(actionMap));
assert.equal([...tariffKeys].filter(k => /^modal_\d+$/.test(k)).length, 25, 'Expected 25 calculation tariff keys.');
assert.ok(tariffKeys.has('request_display'), 'Separate request-display tariff is missing.');
assert.ok(forms['16'].includes('id="hamzadResult"') && forms['16'].includes('id="hamzadNumber"') && forms['16'].includes('id="hamzadDescription"'), 'Hamzad result contract is incomplete.');
assert.ok(forms['18'].includes('id="mokelRequest"') && forms['18'].includes('id="mokelRequestResult"') && forms['18'].includes('onclick="displayMokelRequest()"'), 'Mokel request-display contract is incomplete.');
assert.ok(engine.includes('const abjadHejai = {'), 'Kafe Hejai abjad table missing.');
assert.ok(engine.includes('function getRamlQuestionBank()') && engine.includes('bank.length !== 46') && app.includes('window.populateRamlQuestions()'), 'Raml question bank validation/population is incomplete.');
assert.ok(engine.includes('function applyModalFormOverrides(index,html){\n const saved='), 'Modal form overrides are still disabled.');
assert.ok(!app.includes('delete content.modalOverrides.forms'), 'Normalizer still deletes form overrides.');
assert.ok(app.includes("t:typeof value.t==='string'"), 'Normalizer does not preserve saved modal titles.');
assert.ok(engine.includes('window.ASRAR_MODAL_EDITOR_API=Object.freeze'), 'Admin modal editor API missing.');
assert.ok(!app.includes('function calculateSabab('), 'Old modal calculations remain in app.js.');
assert.ok(index.includes('asrar-modal-engine.js?v=1'), 'New modal engine is not loaded by index.html.');
assert.ok(platform.includes('۲۱ پنجره و ۲۵ عملیات محاسباتی'), 'Admin editor count label is stale.');
console.log('Modal contract validation: PASS');
console.log('21 modal windows; 25 calculation tariff keys; separate request_display tariff; ' + handlers.length + ' paid buttons mapped.');
