import { chromium } from '/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
for (const s of process.argv.slice(2)) {
  const pg = await ctx.newPage();
  await pg.goto(`http://127.0.0.1:5197/?shot=${s}&theme=light`);
  await pg.waitForLoadState('networkidle'); await pg.waitForTimeout(800);
  const html = await pg.evaluate(() => document.documentElement.outerHTML);
  fs.writeFileSync(`current/${s}.html`, html);
  await pg.close();
}
await b.close();
