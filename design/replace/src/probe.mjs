import { chromium } from '/node_modules/playwright-core/index.mjs';
const [,, w, h, url, sel] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const pg = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
await pg.goto(url); await pg.waitForLoadState('networkidle'); await pg.waitForTimeout(600);
console.log(await pg.evaluate((sel) => {
  const out = [];
  for (const el of document.querySelectorAll(sel)) { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); out.push([el.className, el.textContent.trim().slice(0,30), Math.round(r.top), Math.round(r.bottom), Math.round(r.left), Math.round(r.right), cs.position, cs.backgroundColor].join(' | ')); }
  return out.join('\n');
}, sel));
await b.close();
