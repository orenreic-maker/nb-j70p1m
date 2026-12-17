import { chromium } from '/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
for (const w of [390, 320]) {
  const pg = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 568 }, deviceScaleFactor: 2 });
  for (const f of ['01-sos','01b-sos-5','02-confirm','03-settings-list','03b-settings','04-library','05-custom','06-journal','07-sos-empty','08-journal-empty']) {
    await pg.goto(`http://127.0.0.1:5197/mock/${f}.html`); await pg.waitForLoadState('networkidle'); await pg.waitForTimeout(300);
    const r = await pg.evaluate(() => {
      const bad = [];
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width && (r.right > innerWidth + 0.5 || r.left < -0.5) && !el.closest('.living') && !el.classList.contains('ly')) bad.push((el.className.baseVal ?? el.className) + ':' + el.textContent.trim().slice(0, 20));
        if (el.scrollWidth > el.clientWidth + 1 && ['hidden','clip'].includes(getComputedStyle(el).overflowX) && el.textContent.trim()) bad.push('clip:' + (el.className.baseVal ?? el.className));
      }
      const sc = document.querySelector('.screen');
      return { bad: bad.slice(0, 6), scroll: sc ? sc.scrollHeight - sc.clientHeight : null };
    });
    console.log(w, f, JSON.stringify(r));
  }
  await pg.close();
}
await b.close();
