// Regression test for the chapter strip. Needs a local server (python3 -m http.server 8765 from the repo root).
//   node interact.mjs <outdir>     (RI_BASE=https://ethanxu.dev to test the live site)
import { chromium } from 'playwright-core';
const out = process.argv[2] || '.';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
const B = process.env.RI_BASE || 'http://127.0.0.1:8765';
const state = async (label) => console.log(label, await page.evaluate(() => ({ url: location.search, y: Math.round(scrollY), eps: [...document.querySelectorAll('.ep')].map((e) => +e.dataset.n), active: document.querySelector('.pn.active')?.className.replace(/\s*(on|active)\b/g, '').trim(), hud: document.getElementById('hud-c').textContent })));
const wait = (ms) => page.waitForTimeout(ms);

await page.goto(B + '/reverend-insanity/chapter/?n=1', { waitUntil: 'networkidle' });
await wait(1500); await state('start');
await page.keyboard.press('Space'); await wait(1200); await state('space1');
await page.keyboard.press('Space'); await wait(1200); await state('space2');
await page.keyboard.press('ArrowUp'); await wait(1200); await state('up');
// drag an illustration: it should spin (rotateY), then settle back
const wk = page.locator('.pn.active [data-wake]').first();
const bb = await wk.boundingBox();
await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down();
for (let i = 0; i < 10; i++) { await page.mouse.move(bb.x + bb.width / 2 + i * 22, bb.y + bb.height / 2); await wait(16); }
console.log('spin while dragging', await page.evaluate(() => document.querySelector('.pn.active').style.getPropertyValue('--spin')));
await page.mouse.up(); await wait(1600);
console.log('spin after settle', await page.evaluate(() => document.querySelector('.pn.active').style.getPropertyValue('--spin')));
// click (no drag) wakes it
await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await wait(200);
console.log('is-act', await page.evaluate(() => document.querySelector('.pn.active .ri-motif').classList.contains('is-act')));
await page.screenshot({ path: `${out}/i-wake.png` });
// read on to the end: the next chapter is appended and the URL follows
for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, 700); await wait(60); }
await wait(800); await state('read on');
console.log('pour', await page.evaluate(() => getComputedStyle(document.querySelector('.ep')).getPropertyValue('--pour')));
// chapters with arrows
await page.keyboard.press('ArrowRight'); await wait(1600); await state('right');
await page.keyboard.press('ArrowLeft'); await wait(1600); await state('left');
// HUD next
await page.click('#next'); await wait(1600); await state('hud next');
// hold R to rewind
await page.keyboard.down('r'); await wait(1500); await page.keyboard.up('r'); await wait(1300); await state('after hold R');
await page.goBack(); await wait(1500); await state('back');
// dossier in the end card
await page.goto(B + '/reverend-insanity/chapter/?n=399', { waitUntil: 'networkidle' }); await wait(1200);
await page.evaluate(() => document.querySelector('.ep .sc-more').scrollIntoView({ block: 'center' })); await wait(600);
await page.click('.ep .sc-more summary'); await wait(500);
await page.click('.ep .dx-tabs [data-t="fy"]'); await wait(900);
console.log('fy tab', await page.evaluate(() => document.querySelector('.ep .dx-panel').textContent.slice(0, 60)));
await page.screenshot({ path: `${out}/i-399.png` });
// Experience scrolls by itself
await page.evaluate(() => scrollTo(0, 0)); await wait(300);
await page.click('#cinema'); await wait(5000); await state('cinema');
await page.keyboard.press('Escape');
await page.click('#sound'); await wait(300);
console.log('sound', await page.evaluate(() => document.getElementById('sound').textContent));
console.log('errors', errs);
await browser.close();
