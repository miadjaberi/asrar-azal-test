import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ headless: true });
const pageErrors = [];
try {
  const context = await browser.newContext();
  await context.route(/https:\/\/[^/]*\.supabase\.co\/.*/, route => route.abort());
  const page = await context.newPage();
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() =>
    Array.isArray(window.ASRAR_MODAL_MIDS) &&
    window.ASRAR_MODAL_MIDS.length === 21 &&
    window.ASRAR_MODAL_HTML &&
    Object.keys(window.ASRAR_MODAL_HTML).length === 21 &&
    typeof window.show === 'function',
    null,
    { timeout: 30000 }
  );

  const mids = await page.evaluate(() => window.ASRAR_MODAL_MIDS);
  for (let i = 0; i < mids.length; i++) {
    await page.evaluate(index => window.show('modal', index), i);
    await page.waitForSelector('#' + mids[i], { timeout: 5000 });
    const buttons = await page.locator('#' + mids[i] + ' .calculate-btn').count();
    assert.ok(buttons > 0, 'No paid action button in ' + mids[i]);
    const unmapped = await page.locator('#' + mids[i] + ' .calculate-btn[data-coin-action="modal_unmapped"]').count();
    assert.equal(unmapped, 0, 'Unmapped paid action in ' + mids[i]);
  }

  const abjad = await page.evaluate(() => window.calculateAbjad('الله', 'kabir'));
  assert.equal(abjad, 66, 'Abjad Kabir runtime calculation failed.');

  await page.evaluate(() => window.show('modal', 15));
  const ramlOptions = await page.locator('#ramlQuestion option').count();
  assert.equal(ramlOptions, 46, 'Raml select must contain 46 validated questions.');

  await page.evaluate(() => {
    window.show('modal', 16);
    document.getElementById('name').value = 'علی';
    document.getElementById('mother').value = 'فاطمه';
    document.getElementById('calendar').value = 'jalali';
    document.getElementById('year').value = '1370';
    document.getElementById('month').value = '1';
    document.getElementById('day').value = '1';
    window.calculateHamzad();
  });
  const hamzad = await page.evaluate(() => ({
    visible: document.getElementById('hamzadResult').style.display !== 'none',
    number: document.getElementById('hamzadNumber').textContent.trim(),
    description: document.getElementById('hamzadDescription').textContent.trim()
  }));
  assert.ok(hamzad.visible && hamzad.number && hamzad.description, 'Hamzad calculation did not render its result.');

  await page.evaluate(() => {
    window.show('modal', 18);
    document.getElementById('mokelName').value = 'علی';
    document.getElementById('mokelRequest').value = 'گشایش کار';
    window.displayMokelRequest();
    window.calculateMokel();
  });
  const mokel = await page.evaluate(() => ({
    requestVisible: document.getElementById('mokelRequestResult').style.display !== 'none',
    resultVisible: document.getElementById('mokelResult').style.display !== 'none'
  }));
  assert.ok(mokel.requestVisible && mokel.resultVisible, 'Mokel request display/calculation did not render.');

  await page.evaluate(() => {
    window.show('modal', 3);
    document.getElementById('marSepMan').value = 'علی';
    document.getElementById('marSepManMother').value = 'فاطمه';
    document.getElementById('marSepWoman').value = 'سارا';
    document.getElementById('marSepWomanMother').value = 'مریم';
    window.calculateMarriageSeparation();
  });
  const marriage = await page.locator('#marSepResult').textContent();
  assert.ok(marriage && marriage.trim(), 'Marriage/separation calculation did not render a result.');

  assert.deepEqual(pageErrors, [], 'Browser runtime errors: ' + pageErrors.join(' | '));
  console.log('Modal browser checks: PASS (21 windows, Abjad, Raml, Hamzad, Mokel, marriage/separation).');
} finally {
  await browser.close();
}
