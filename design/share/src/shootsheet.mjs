import { chromium } from '/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const pg = await b.newPage({ viewport: { width: 2400, height: 1200 }, deviceScaleFactor: 1 });
await pg.goto('http://127.0.0.1:5194/mock-sheet.html'); await pg.waitForLoadState('networkidle'); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(800);
await pg.screenshot({ path: process.argv[2], fullPage: true });
await b.close();
