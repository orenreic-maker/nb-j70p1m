import { chromium } from '/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const pg = await ctx.newPage();
await pg.goto('http://127.0.0.1:5194/?shot=share&theme=light'); await pg.waitForTimeout(2500);
const d = await pg.evaluate(() => document.querySelector('#card').toDataURL('image/png'));
(await import('fs')).writeFileSync(process.argv[2], Buffer.from(d.split(',')[1], 'base64'));
await b.close();
