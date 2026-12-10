import { chromium } from '/node_modules/playwright-core/index.mjs';
// node shootcard.mjs out.png "c=A&d=20" [...pairs]
const args = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
for (let i = 0; i < args.length; i += 2) {
  const pg = await ctx.newPage();
  await pg.goto(`http://127.0.0.1:5194/mock-card.html?${args[i + 1]}`);
  await pg.waitForSelector('body[data-ready]'); await pg.waitForLoadState('networkidle'); await pg.waitForTimeout(400);
  await pg.screenshot({ path: args[i] }); await pg.close();
}
await b.close();
