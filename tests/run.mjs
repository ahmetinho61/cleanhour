// CleanHour end-to-end checks with Playwright (headless Chromium).
// Run:  npm test      (set PLAYWRIGHT_BROWSERS_PATH=0 if Chromium was installed into node_modules)
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL = process.env.CLEANHOUR_URL || pathToFileURL(path.join(ROOT, 'index.html')).href;
const FIX = f => path.join(ROOT, 'tests', 'fixtures', f);
const SHOTS = path.join(ROOT, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
const consoleErrors = [];
let modelLine = '';

function assert(cond, msg) { if (!cond) throw new Error(msg); }
async function test(name, fn) {
  try { await fn(); results.push([true, name]); console.log('  ✔', name); }
  catch (e) { results.push([false, name, e.message]); console.log('  ✘', name, '\n     →', e.message); }
}

const browser = await chromium.launch();
async function open({ locale = 'tr-TR', width = 1280, height = 900, hash = '', context } = {}) {
  const ctx = context || await browser.newContext({ locale, viewport: { width, height }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('console', m => {
    if (m.type() === 'error') consoleErrors.push(m.text());
    if (m.text().startsWith('CleanHour model check')) modelLine = m.text();
  });
  page.on('pageerror', e => consoleErrors.push(String(e)));
  await page.goto(URL + hash);
  return { page, ctx };
}
const openSettings = card => card.locator('details.settings').evaluate(d => { d.open = true; });
const kpiText = page => page.$$eval('#kpis .kpi', els => els.map(e => ({ text: e.innerText.replace(/\s+/g, ' ').trim(), bad: e.classList.contains('bad') })));
const devResults = page => page.$$eval('.dev', els => els.map(e => ({
  name: e.querySelector('.dev-head input').value,
  when: e.querySelector('.when').innerText.trim(),
  diff: [...e.querySelectorAll('tbody tr')].pop().innerText.replace(/\s+/g, ' ').trim(),
  msgs: [...e.querySelectorAll('.msg')].map(m => m.innerText.trim()),
})));

console.log('CleanHour tests\n');

// ---------------------------------------------------------------- model + modes
{
  const { page, ctx } = await open();

  await test('model check is logged: annual average ≈ 427 g/kWh, coal share ≈ 32%', async () => {
    const m = /average ([\d.]+) .*coal share ([\d.]+)%/.exec(modelLine);
    assert(m, 'model check line not found: ' + modelLine);
    assert(Math.abs(+m[1] - 427) < 3, 'average ' + m[1]);
    assert(Math.abs(+m[2] - 32) < 1.5, 'coal share ' + m[2]);
    console.log('     ', modelLine);
  });

  await test('season defaults to winter in December', async () => {
    const pressed = await page.getAttribute('[data-season=winter]', 'aria-pressed');
    const month = new Date().getMonth();
    if ([11, 0, 1].includes(month)) assert(pressed === 'true', 'winter not selected');
  });

  await page.click('[data-season=winter]');
  for (const mode of ['climate', 'winwin', 'bill']) {
    await page.click(`[data-mode=${mode}]`);
    const k = await kpiText(page);
    console.log(`     [${mode}] ` + k.map(x => (x.bad ? '(RED) ' : '') + x.text).join(' | '));
    for (const d of await devResults(page)) console.log(`        ${d.name}: ${d.when} | ${d.diff}${d.msgs.length ? ' | ' + d.msgs.join(' ') : ''}`);
  }

  await test('Win-win mode saves both CO₂ and money (no negative CO₂)', async () => {
    await page.click('[data-mode=winwin]');
    const k = await kpiText(page);
    assert(!k[0].bad, 'CO₂ card is red in win-win');
    assert(/^Yılda önlenen CO₂ [\d.,]+ kg/.test(k[0].text), 'CO₂ card: ' + k[0].text);
    assert(!/[−-]\s*\d/.test(k[0].text.split('kg')[0]), 'negative CO₂ value: ' + k[0].text);
    assert(/tasarruf/i.test(k[2].text), 'bill card should show savings: ' + k[2].text);
    for (const d of await devResults(page)) assert(!/\+/.test(d.diff), `${d.name} got worse in win-win: ${d.diff}`);
  });

  await test('Winter: washing machine moves from 19:00 to around midday', async () => {
    const d = (await devResults(page))[0];
    const m = /(\d\d):(\d\d)/.exec(d.when);
    assert(/19:00/.test(d.when), 'usual time not 19:00: ' + d.when);
    const h = +m[1] + +m[2] / 60;
    assert(h >= 10 && h <= 14, 'suggested start not around noon: ' + d.when);
  });

  await test('Bill mode flags extra CO₂ in red and never prints "−-"', async () => {
    await page.click('[data-mode=bill]');
    const k = await kpiText(page);
    const anyRed = await page.$$eval('.reco.bad, .msg.red', els => els.length);
    assert(anyRed > 0, 'no red warning on any appliance in bill mode');
    if (k[0].bad) assert(/DAHA FAZLA CO₂/.test(k[0].text) && /\+/.test(k[0].text), 'red CO₂ card text: ' + k[0].text);
    const body = await page.innerText('body');
    assert(!/[−-]\s?[−-]\s?\d/.test(body) && !body.includes('NaN') && !body.includes('undefined'), 'bad number formatting in page');
  });

  await test('Win-win "no hour" message when nothing is cleaner and cheaper', async () => {
    await page.click('[data-mode=winwin]');
    const card = page.locator('.dev').first();
    await openSettings(card);
    // usual 22:00, window 22:00–02:00: all night slots cost the same and get dirtier after 22:00
    await card.locator('[data-field=usual]').fill('22:00');
    await card.locator('[data-field=earliest]').fill('22:00');
    await card.locator('[data-field=latest]').fill('02:00');
    const txt = await card.innerText();
    assert(/Bu aralıkta hem daha temiz hem daha ucuz saat yok, İklim modunu dene/.test(txt) && /22:00 saatini koru/.test(txt), 'message missing: ' + txt.slice(0, 300));
    await card.locator('[data-field=usual]').fill('19:00');
    await card.locator('[data-field=earliest]').fill('07:00');
    await card.locator('[data-field=latest]').fill('23:00');
  });

  await test('Season switch changes chart and insight', async () => {
    const before = await page.innerText('#insight');
    await page.click('[data-season=summer]');
    assert((await page.getAttribute('[data-season=summer]', 'aria-pressed')) === 'true', 'summer not pressed');
    const after = await page.innerText('#insight');
    assert(before !== after, 'insight did not change');
    assert(/Yaz/.test(await page.innerText('#kpiNote')), 'KPI note does not mention summer');
    await page.click('[data-season=winter]');
  });

  await test('Insight shows the hidden conflict on the three-time tariff', async () => {
    const t = await page.innerText('#insight');
    assert(/Gizli çatışma/.test(t) && /12:00/.test(t), t);
  });

  await test('Chart tooltip shows hour, g/kWh, TL/kWh and source mix', async () => {
    await page.locator('#hover').scrollIntoViewIfNeeded();
    const box = await page.locator('#hover').boundingBox();
    await page.mouse.move(box.x + box.width * (13.5 / 24), box.y + box.height / 2);
    const tip = await page.innerText('#tip');
    assert(/13:00–14:00/.test(tip) && /g CO₂\/kWh/.test(tip) && /TL\/kWh/.test(tip) && /Kömür/.test(tip) && /Güneş/.test(tip), tip);
    assert(await page.$eval('#tip', e => e.classList.contains('on')), 'tooltip not visible');
  });

  await test('Chart draws usual and suggested bars; overnight runs split in two', async () => {
    assert((await page.$$('.runbar')).length === 2, 'expected 2 bars for washer');
    // Dishwasher at usual 20:00 for 2.5 h would end at 22:30. Force an overnight run with Bill mode on the EV (22:00 → 00:00)
    await page.selectOption('#chartDev', { index: 1 });
    const card = page.locator('.dev').nth(1);
    await openSettings(card);
    await card.locator('[data-field=usual]').fill('23:00');
    // usual 23:00–01:30 crosses midnight → 2 pieces; the suggestion (22:00–00:30) crosses too → 2 pieces
    const xs = await page.$$eval('.runbar', els => els.map(e => +e.getAttribute('x')));
    const left = await page.$eval('#hover', e => +e.getAttribute('x'));
    assert(xs.length === 4, 'expected 4 bar pieces, got ' + xs.length);
    assert(xs.filter(x => Math.abs(x - left) < 0.5).length === 2, 'no pieces starting at 00:00');
    await card.locator('[data-field=usual]').fill('20:00');
  });

  await test('Typing in an input keeps focus', async () => {
    await openSettings(page.locator('.dev').first());
    const input = page.locator('.dev').first().locator('[data-field=kwh]');
    await input.click(); await input.press('Control+A');
    await page.keyboard.type('1.25', { delay: 40 });
    assert(await input.evaluate(e => e === document.activeElement), 'kWh input lost focus');
    assert((await input.inputValue()) === '1.25', 'value is ' + await input.inputValue());
    const name = page.locator('.dev').first().locator('[data-field=name]');
    await name.click(); await page.keyboard.press('End'); await page.keyboard.type(' (alt kat)', { delay: 30 });
    assert(await name.evaluate(e => e === document.activeElement), 'name input lost focus');
    assert((await page.innerText('#chartDev option:checked')).includes('(alt kat)'), 'chart select not updated');
    await input.fill('0.9');
  });

  await test('Add and remove appliances', async () => {
    await page.selectOption('#presetSel', 'dryer');
    await page.click('#addBtn');
    assert((await page.$$('.dev')).length === 4, 'not 4 cards after add');
    assert((await page.locator('.dev').last().locator('[data-field=name]').inputValue()) === 'Kurutma makinesi', 'dryer card missing');
    await page.locator('.dev').last().locator('[data-remove]').click();
    assert((await page.$$('.dev')).length === 3, 'not 3 cards after remove');
    assert(/3 cihaz/.test(await page.innerText('#kpiNote')), 'KPI note not updated');
  });

  await test('Scale card: default 442,000 households, chips change the result', async () => {
    assert((await page.inputValue('#hh')) === '442000', 'default households');
    const a = await page.innerText('#scaleOut');
    await page.click('[data-hh="1"]');
    const b = await page.innerText('#scaleOut');
    assert(a !== b && /t CO₂/.test(b), `${a} → ${b}`);
    await page.click('[data-hh="442000"]');
  });

  await test('Language switch EN ↔ TR translates everything', async () => {
    await page.click('#langBtn');
    assert((await page.getAttribute('html', 'lang')) === 'en', 'lang attr not en');
    const body = await page.innerText('body');
    assert(/CO₂ avoided per year/.test(body) && /How does CleanHour work/.test(body) && /Your appliances/.test(body) && /Dishwasher/.test(body), 'English text missing');
    assert(!/\b(kpi_|how_|res_|th_|lg_|tt_|csv_|ch_)[a-z_]+\b/.test(body), 'raw i18n key visible');
    assert(!/Cihazların|Yılda önlenen/.test(body), 'Turkish leftovers in English UI');
    await page.click('#langBtn');
    assert(/Yılda önlenen CO₂/.test(await page.innerText('body')), 'Turkish text missing after switching back');
  });

  await test('CSV upload: timestamped rows → "Senin verin"; missing hours → error; back to model', async () => {
    await page.setInputFiles('#csvFile', FIX('valid-timestamped.csv'));
    await page.waitForFunction(() => document.querySelector('#srcBadge').textContent === 'Senin verin');
    assert(/48 satır/.test(await page.innerText('#csvMsg')), await page.innerText('#csvMsg'));
    assert(await page.isVisible('#backModel'), 'back button hidden');
    await page.setInputFiles('#csvFile', FIX('missing-hours.csv'));
    await page.waitForFunction(() => document.querySelector('#csvMsg').className === 'err');
    const err = await page.innerText('#csvMsg');
    assert(/Eksik saatler: 5, 13/.test(err), err);
    assert((await page.innerText('#srcBadge')) === 'Senin verin', 'bad file should keep previous data');
    await page.click('#backModel');
    assert((await page.innerText('#srcBadge')) === 'Model verisi', 'badge not back to Model');
    assert(!(await page.isVisible('#backModel')), 'back button still visible');
  });

  await test('.ics download: one weekly event per appliance with a 5-minute reminder', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#icsBtn')]);
    assert(dl.suggestedFilename() === 'cleanhour.ics', dl.suggestedFilename());
    const file = path.join(ROOT, 'test-results', 'cleanhour.ics');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await dl.saveAs(file);
    const ics = fs.readFileSync(file, 'utf8');
    assert(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.trim().endsWith('END:VCALENDAR'), 'calendar wrapper');
    assert((ics.match(/BEGIN:VEVENT/g) || []).length === 3, 'event count');
    assert(/RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR/.test(ics), 'washer 3×/week rule');
    assert(/RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,FR,SA/.test(ics), 'dishwasher 5×/week rule');
    assert((ics.match(/TRIGGER:-PT5M/g) || []).length === 3, 'reminders');
    assert(/DTSTART;TZID=Europe\/Istanbul:\d{8}T1145\d\d/.test(ics), 'washer start 11:45');
    assert(ics.split('\r\n').every(l => l.length <= 75), 'line longer than 75 chars');
  });

  await test('Share link encodes state; opening it restores the state', async () => {
    await page.click('[data-mode=climate]');
    await page.click('[data-season=summer]');
    await page.fill('#hh', '120000');
    await page.click('#shareBtn');
    const link = await page.inputValue('#shareOut');
    assert(/#s=[A-Za-z0-9_-]+$/.test(link), 'link: ' + link.slice(0, 80));
    const { page: p2, ctx: c2 } = await open({ locale: 'en-US', hash: link.slice(link.indexOf('#')) });
    assert((await p2.getAttribute('[data-mode=climate]', 'aria-pressed')) === 'true', 'mode not restored');
    assert((await p2.getAttribute('[data-season=summer]', 'aria-pressed')) === 'true', 'season not restored');
    assert((await p2.inputValue('#hh')) === '120000', 'households not restored');
    assert(/Washing machine|Çamaşır/.test(await p2.inputValue('.dev [data-field=name]')), 'devices not restored');
    assert((await p2.getAttribute('html', 'lang')) === 'en', 'recipient language should stay their own');
    await c2.close();
  });

  await test('Settings persist in localStorage after reload', async () => {
    await page.goto(URL);
    assert((await page.inputValue('#hh')) === '120000', 'households not persisted');
    assert((await page.getAttribute('[data-mode=climate]', 'aria-pressed')) === 'true', 'mode not persisted');
  });

  await test('Corrupt share link is ignored without errors', async () => {
    const { page: p3, ctx: c3 } = await open({ hash: '#s=%%%notbase64' });
    assert((await p3.$$('.dev')).length === 3, 'defaults not loaded');
    const { page: p4, ctx: c4 } = await open({ hash: '#s=bm90IGpzb24' });
    assert((await p4.$$('.dev')).length === 3, 'defaults not loaded (bad JSON)');
    await c3.close(); await c4.close();
  });

  await ctx.close();
}

// ---------------------------------------------------------------- screenshots + layout
for (const [w, h, name, locale] of [[1280, 900, 'desktop', 'en-US'], [390, 844, 'mobile', 'en-US'], [1280, 900, 'desktop-tr', 'tr-TR'], [390, 844, 'mobile-tr', 'tr-TR']]) {
  await test(`Layout at ${w}px (${locale}): no horizontal scroll, screenshot saved`, async () => {
    const { page, ctx } = await open({ width: w, height: h, locale });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    assert(sw <= w, `page is ${sw}px wide`);
    const overflowing = await page.evaluate(() => [...document.querySelectorAll('.card')].filter(c => c.scrollWidth > c.clientWidth + 1).map(c => c.className + ':' + (c.querySelector('h2')?.textContent || c.dataset.id || '')));
    assert(!overflowing.length, 'cards overflow: ' + overflowing.join(', '));
    await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
    if (name === 'desktop') await page.screenshot({ path: path.join(SHOTS, 'hero.png'), clip: { x: 0, y: 0, width: 1280, height: 900 } });
    await ctx.close();
  });
}

await test('No console errors during the whole run', async () => {
  assert(!consoleErrors.length, consoleErrors.join('\n'));
});

await browser.close();
const failed = results.filter(r => !r[0]);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) { failed.forEach(f => console.log('FAILED:', f[1], '→', f[2])); process.exit(1); }
