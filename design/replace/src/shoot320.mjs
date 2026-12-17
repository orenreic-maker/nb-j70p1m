import { chromium } from '/node_modules/playwright-core/index.mjs';
// usage: node shoot320.mjs sel out query [out query...]   (sel '-' = no scroll), 320x568 @2x, app height fixed to viewport
const [,, sel, ...args] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 });
for (let i = 0; i < args.length; i += 2) {
  const pg = await ctx.newPage();
  await pg.goto(`http://127.0.0.1:5197/${args[i + 1]}`);
  await pg.waitForLoadState('networkidle'); await pg.evaluate(() => document.fonts.ready);
  await pg.evaluate((sel) => {
    document.documentElement.style.setProperty('--app-h', '568px');
    const app = document.querySelector('#app'); if (app) app.style.height = '568px';
    if (sel !== '-') { const el = document.querySelector(sel); const sc = el.closest('.screen'); sc.scrollTop += el.getBoundingClientRect().top - 70; }
  }, sel);
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: args[i] }); await pg.close();
}
await b.close();
