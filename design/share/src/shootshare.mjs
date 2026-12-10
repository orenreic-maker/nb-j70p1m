import { chromium } from '/node_modules/playwright-core/index.mjs';
const args = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
for (let i = 0; i < args.length; i += 2) {
  const pg = await ctx.newPage();
  await pg.goto(`http://127.0.0.1:5194/mock-share.html?${args[i + 1]}`);
  await pg.waitForSelector('body[data-ready]'); await pg.waitForLoadState('networkidle');
  for (const f of pg.frames()) { try { await f.waitForSelector('body[data-ready]', { timeout: 8000 }); } catch {} }
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: args[i] }); await pg.close();
}
await b.close();
