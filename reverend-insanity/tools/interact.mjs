import { chromium } from 'playwright-core';
const out = process.argv[2];
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
const B = process.env.RI_BASE || 'http://127.0.0.1:8765';
const state = async (label) => console.log(label, await page.evaluate(() => ({ url: location.pathname + location.search, scene: document.querySelector('.sc.active')?.dataset.sc, line: document.querySelector('.sc.active .sc-copy')?.textContent.trim().slice(0, 70), y: Math.round(scrollY), seal: document.querySelector('.cv-seal')?.textContent })));

await page.goto(B + '/reverend-insanity/chapter/?n=1', { waitUntil: 'networkidle' });
await page.waitForTimeout(800); await state('start');
await page.keyboard.press('Space'); await page.waitForTimeout(1400); await state('space1');
await page.keyboard.press('Space'); await page.waitForTimeout(1400); await state('space2');
await page.click('.sc.active .sc-wake'); await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/i-wake.png` });
console.log('is-act', await page.evaluate(() => document.querySelector('.sc.active .ri-motif').classList.contains('is-act')));
await page.keyboard.press('ArrowRight'); await page.waitForTimeout(900); await state('right');
await page.keyboard.press('ArrowRight'); await page.waitForTimeout(900); await state('right2');
// hold to rewind on empty space
await page.mouse.move(700, 60); await page.mouse.down(); await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/i-rewind.png` });
await page.waitForTimeout(1200); await page.mouse.up(); await page.waitForTimeout(900); await state('after-hold');
// scrubber click
const tb = await page.locator('#track').boundingBox();
await page.mouse.click(tb.x + tb.width * 0.5, tb.y + tb.height / 2); await page.waitForTimeout(1000); await state('scrub-50%');
await page.goBack(); await page.waitForTimeout(1000); await state('back');
// rebirth mark
await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
await page.click('#marks a[data-n="399"]'); await page.waitForTimeout(1000); await state('mark399');
await page.screenshot({ path: `${out}/i-399.png` });
// cinema
await page.click('#cinema'); await page.waitForTimeout(7200); await state('cinema');
await page.click('#sound'); await page.waitForTimeout(300);
console.log('sound', await page.evaluate(() => document.getElementById('sound').textContent));
console.log('errors', errs);
await browser.close();
