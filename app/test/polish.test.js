/**
 * Cross-tab polish: the hero share button is one box on היום, הכיס and הגוף,
 * and the pocket hero image runs edge to edge.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { webkit } from 'playwright';
import { HOME_TITLE } from '../src/health.js';

const PORT = 4194;

function waitForServer(url) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok || res.status === 304) { resolve(); return; }
      } catch { /* not up yet */ }
      if (Date.now() - start > 20000) reject(new Error('preview server did not start'));
      else setTimeout(tick, 200);
    };
    tick();
  });
}

async function ready(page, url) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  if (url.includes('shot=health')) await page.waitForTimeout(1500);
  else await page.waitForTimeout(160);
  await page.evaluate(() => {
    document.documentElement.classList.add('reduce');
    const sc = document.querySelector('.screen');
    if (sc) sc.scrollTop = 0;
  });
}

test('share button, pocket hero and shekel spacing match across tabs', { timeout: 180000 }, async () => {
  const server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: new URL('..', import.meta.url).pathname,
    stdio: 'ignore',
  });
  let browser;
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await webkit.launch();
    for (const width of [320, 390, 430]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        deviceScaleFactor: 1,
        hasTouch: true,
        isMobile: true,
      });
      const page = await context.newPage();
      const boxes = [];
      for (const shot of ['home', 'pocket', 'health']) {
        await ready(page, `http://127.0.0.1:${PORT}/?shot=${shot}&theme=light&sat=0`);
        const box = await page.locator('.hero .hero-act').boundingBox();
        assert.ok(box, `${shot} at ${width} has a hero share button`);
        boxes.push({ shot, ...box });
        if (shot === 'pocket') {
          const sky = await page.locator('.pk-stage img.sky.day').boundingBox();
          assert.ok(sky, 'pocket sky is visible');
          assert.ok(Math.abs(sky.x) <= 0.5, `pocket sky left ${sky.x} at ${width}`);
          assert.ok(Math.abs(sky.x + sky.width - width) <= 0.5, `pocket sky right ${sky.x + sky.width} at ${width}, viewport ${width}`);
        }
        if (shot === 'home') {
          const fit = await page.locator('[data-go="health"] .one').evaluate((el) => ({
            scroll: el.scrollWidth,
            client: el.clientWidth,
            overflow: getComputedStyle(el).textOverflow,
            text: el.textContent,
          }));
          assert.equal(fit.overflow, 'clip', `health title still ellipsizes at ${width}`);
          assert.ok(fit.scroll <= fit.client + 0.5, `health title “${fit.text}” is ${fit.scroll}px in a ${fit.client}px row at ${width}`);
          const glued = await page.evaluate(() => [...document.querySelectorAll('.nl-unit')].filter((el) => !/^\s/.test(el.textContent || '') || /\d₪|₪\d/.test(el.textContent || '')).map((el) => el.textContent));
          assert.deepEqual(glued, [], `glued shekel at ${width}`);
          if (width === 320) {
            const rows = await page.locator('[data-go="health"] .one.fit').evaluate((el, titles) => {
              const bar = el.closest('.slim')?.querySelector('.slimbar');
              const overflow = getComputedStyle(el).textOverflow;
              return titles.map(([id, text]) => {
                el.textContent = text;
                return {
                  id,
                  text,
                  scroll: el.scrollWidth,
                  client: el.clientWidth,
                  overflow,
                  hasBar: !!bar,
                };
              });
            }, Object.entries(HOME_TITLE));
            assert.ok(rows.length === Object.keys(HOME_TITLE).length, 'every home title was measured');
            assert.ok(rows[0].hasBar, 'the 320 home row includes the progress bar');
            const overflow = rows.filter((row) => row.scroll > row.client + 0.5 || row.overflow !== 'clip');
            assert.deepEqual(overflow.map((row) => `${row.id} “${row.text}” ${row.scroll}px in ${row.client}px`), []);
          }
        }
        if (shot === 'health') {
          const info = page.locator('.hero-info');
          assert.equal(await info.count(), 1);
          assert.equal(await info.getAttribute('data-act'), 'info');
          const sub = await page.locator('.hero-tt p').innerText();
          assert.match(sub, /הערכה כללית/);
          assert.equal(await page.locator('.hero .hero-act').getAttribute('data-go'), 'share');
        }
      }
      const [a, b, c] = boxes;
      for (const other of [b, c]) {
        for (const key of ['x', 'y', 'width', 'height']) {
          assert.ok(Math.abs(a[key] - other[key]) <= 0.5, `${a.shot} vs ${other.shot} ${key} at ${width}: ${a[key]} vs ${other[key]}`);
        }
      }
      await context.close();
    }

    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await ready(page, `http://127.0.0.1:${PORT}/?shot=journal&theme=light&sat=0`);
    const axis = await page.evaluate(() => {
      const labels = [...document.querySelectorAll('.haxis span')].map((el) => ({
        t: el.textContent,
        x: el.getBoundingClientRect().x,
      }));
      const bars = [...document.querySelectorAll('.hb i')].map((el) => el.getBoundingClientRect().x);
      return { labels, bars };
    });
    const x00 = axis.labels.find((l) => l.t === '00').x;
    const x23 = axis.labels.find((l) => l.t === '23').x;
    assert.ok(x00 < x23, `00 (${x00}) is right of 23 (${x23})`);
    assert.equal(axis.bars.length, 24);
    assert.ok(axis.bars[0] < axis.bars[23], 'hour 0 bar is right of hour 23');
    assert.ok(Math.abs(axis.bars[0] - x00) < Math.abs(axis.bars[0] - x23), 'first bar sits with 00');

    await ready(page, `http://127.0.0.1:${PORT}/?shot=journal&theme=light&sat=0&nobars=1`);
    const empty = await page.evaluate(() => document.body.innerText);
    assert.match(empty, /עוד לא נרשם חשק השבוע\. כשירשם, יופיע כאן הגרף\./);
    assert.doesNotMatch(empty, /חשק בשבוע/);
    assert.match(empty, /מתחילת השבוע נחסכו/);
    assert.doesNotMatch(empty, /גלים עברו השבוע|גל אחד עבר השבוע/);
    await context.close();
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
  }
});
