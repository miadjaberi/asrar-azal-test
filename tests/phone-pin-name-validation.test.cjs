const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const source = fs.readFileSync(path.join(__dirname, '../supabase/functions/phone-pin-auth/index.ts'), 'utf8');
const match = source.match(/function isValidDisplayName\(value\) \{[\s\S]*?\n\}/);
assert.ok(match, 'server-side display-name validator must exist');
const sandbox = {};
vm.runInNewContext(match[0] + '\nglobalThis.validateName = isValidDisplayName;', sandbox);
const validateName = sandbox.validateName;

test('accepts Persian, Arabic-script and Latin names within the limit', () => {
  assert.equal(validateName('میعاد جابری'), true);
  assert.equal(validateName('Miad Jaberi'), true);
  assert.equal(validateName('Miad جابری'), true);
  assert.equal(validateName('Élodie'), true);
});

test('trims surrounding whitespace and enforces 2–60 characters', () => {
  assert.equal(validateName('  میعاد  '), true);
  assert.equal(validateName('م'), false);
  assert.equal(validateName('م'.repeat(60)), true);
  assert.equal(validateName('م'.repeat(61)), false);
});

test('rejects empty names, digits, punctuation, markup and emoji', () => {
  for (const value of ['', '   ', 'Miad7', '<script>', 'Miad Jaberi!', '🙂🙂', 'John_Doe']) {
    assert.equal(validateName(value), false, value);
  }
});
