import { chromium } from '/node_modules/playwright-core/index.mjs';
const [,, w, h, s, sel, ...args] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +s });
for (let i = 0; i < args.length; i += 2) {
  const pg = await ctx.newPage();
  await pg.goto(`http://127.0.0.1:5197/${args[i + 1]}`);
  await pg.waitForLoadState('networkidle'); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(900);
  if (sel !== '-') await pg.evaluate((sel) => { const el = document.querySelector(sel); const sc = el.closest('.screen'); const r = el.getBoundingClientRect(); sc.scrollTop += r.top - 90; }, sel);
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: args[i] }); await pg.close();
}
await b.close();
