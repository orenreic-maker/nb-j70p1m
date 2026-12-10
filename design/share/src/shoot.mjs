import { chromium } from '/node_modules/playwright-core/index.mjs';
// usage: node shoot.mjs port outdir shot[:theme[:full]] ...
const [port, out, ...shots] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
for (const s of shots) {
  const [shot, theme = 'light', full] = s.split(':');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: theme });
  const pg = await ctx.newPage();
  await pg.goto(`http://127.0.0.1:${port}/?shot=${shot}&theme=${theme}`);
  await pg.waitForTimeout(1500);
  if (full === 'bottom') { await pg.mouse.move(200, 500); for (let i = 0; i < 6; i++) { await pg.mouse.wheel(0, 200); await pg.waitForTimeout(150); } await pg.waitForTimeout(2500); }
  else if (full === 'top') { await pg.evaluate(() => document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; })); await pg.waitForTimeout(400); }
  else if (full) await pg.addStyleTag({ content: 'nav.tab{position:static!important}' });
  await pg.screenshot({ path: `${out}/${shot}-${theme}${full ? '-' + full : ''}.png`, fullPage: full === 'full' });
  await ctx.close();
}
await b.close();
