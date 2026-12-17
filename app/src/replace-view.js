import { spot } from './art.js';
import { esc } from './calc.js';
import { icon } from './icons.js';
import { checkText } from './filter.js';
import {
  PRESET_GROUPS, REPLACE_EMOJIS, REPLACE_MAX, REPLACE_MIN,
  actionsReady, canAdd, journalRows, milestoneFor, moveAction, tallyFor,
} from './replace.js';
import { canPersist, save, st } from './store.js';
import { ui } from './ui-state.js';

const ltr = (n) => `<bdi dir="ltr">${n}</bdi>`;

function emo(char, cls = '') {
  return `<span class="emo ${cls}" aria-hidden="true">${char}</span>`;
}

function grip() {
  return `<span class="grip" data-drag="1" role="button" tabindex="0" aria-label="גרירה לשינוי הסדר"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.25"/><circle cx="15" cy="6" r="1.25"/><circle cx="9" cy="12" r="1.25"/><circle cx="15" cy="12" r="1.25"/><circle cx="9" cy="18" r="1.25"/><circle cx="15" cy="18" r="1.25"/></svg></span>`;
}

function countLabel(n) {
  if (n === 1) return 'פעולה אחת';
  return `${ltr(n)} פעולות`;
}

function leftPhrase(left) {
  if (left === 1) return 'עוד פעם אחת';
  return `עוד ${ltr(left)} פעמים`;
}

function achName(at) {
  return `<span class="rp-ach-name">״במקום סיגריה · ${ltr(at)}״</span>`;
}

function milestoneTitle(progress) {
  if (progress.done) return `הישג ${achName(progress.at)} הושג`;
  return `${leftPhrase(progress.left)} להישג ${achName(progress.at)}`;
}

export function replaceSettingsValue() {
  const n = (st.replacements || []).length;
  if (!n) return 'עוד לא';
  return countLabel(n);
}

export function sosReplaceSection() {
  const actions = st.replacements || [];
  if (!actionsReady(actions)) {
    const short = actions.length > 0 && actions.length < REPLACE_MIN;
    const left = REPLACE_MIN - actions.length;
    const title = short
      ? (left === 1 ? 'עוד פעולה אחת, והן יופיעו כאן' : `עוד ${ltr(left)} פעולות, והן יופיעו כאן`)
      : 'מה עושים במקום סיגריה?';
    const body = short
      ? 'בוחרים 3 עד 5 דברים שעוזרים לעבור את החשק.'
      : 'בוחרים 3 עד 5 דברים שעוזרים לעבור את החשק. הם יופיעו כאן ככפתורים.';
    return `<div class="rp-sec">
      <div class="rp-hd"><span class="h2">במקום סיגריה</span></div>
      <div class="rp-empty">
        <div class="rp-emos">${emo('💻')}${emo('🚶')}${emo('📞')}</div>
        <div class="t">${title}</div>
        <p>${body}</p>
        <button class="btn ghost rp-pick" data-act="replace-open" data-from="sos">${icon('plus', 18, 'var(--c-hill)', 2)}לבחור פעולות</button>
      </div>
    </div>`;
  }
  const pills = actions.map((a) => `<button class="rp-act" data-act="replace-log" data-id="${esc(a.id)}">${emo(a.emoji)}<span class="t">${esc(a.label)}</span></button>`).join('');
  return `<div class="rp-sec">
    <div class="rp-hd"><span class="h2">במקום סיגריה</span><button class="rp-edit" data-act="replace-open" data-from="sos">לעריכה</button></div>
    <p class="rp-sub">נגיעה אחת על מה שעשית, והחשק נרשם כגל שעבר.</p>
    <div class="rp-acts">${pills}</div>
  </div>`;
}

function leaf(name, style, cls = '') {
  return `<img class="rp-leaf${cls ? ` ${cls}` : ''}" src="art/leaves/${name}.png" alt="" style="${style}">`;
}

export function replaceDone() {
  const logs = st.replacementLogs || [];
  const entry = logs.find((l) => l.id === ui.replaceLogId) || logs.at(-1);
  if (!entry) return '';
  const tally = tallyFor(st, entry.actionId);
  const progress = milestoneFor(logs.length);
  const width = Math.round(progress.ratio * 100);
  return `<div class="sos-screen screen rp rp-done">
    <div class="topbar rp-done-top"><button class="iconbtn" data-act="replace-home" aria-label="סגירה">${icon('close', 16)}</button></div>
    <div class="rp-hero">
      ${leaf('leaf-sage', 'left:34px;top:118px;width:26px;transform:rotate(-35deg)')}
      ${leaf('leaf-apricot', 'right:40px;top:96px;width:24px;transform:rotate(40deg)')}
      ${leaf('leaf-mid', 'left:70px;top:236px;width:20px;transform:rotate(70deg)', 'low')}
      ${leaf('leaf-hill', 'right:64px;top:250px;width:22px;transform:rotate(-60deg)', 'low')}
      ${leaf('leaf-paper', 'right:118px;top:70px;width:16px;transform:rotate(15deg)')}
      <div class="rp-halo"></div>
      <div class="rp-disc">${emo(entry.emoji, 'big')}</div>
      <div class="rp-check">${icon('check', 20, 'var(--c-bg)', 2.6)}</div>
    </div>
    <div class="rp-done-body">
      <div class="eyebrow" style="color:var(--c-hill)">נרשם · במקום סיגריה</div>
      <div class="h-display rp-done-h">עוד גל שעבר</div>
      <p class="lead rp-done-p">במקום סיגריה: <b>${esc(entry.label)}</b></p>
      <div class="rp-tally">
        <div class="rp-tally-n">${ltr(tally)}</div>
        <div class="rp-tally-t">פעמים שהפעולה הזו עזרה לך</div>
      </div>
      <div class="rp-ach">${spot('medal', 40)}<div><div class="t">${milestoneTitle(progress)}</div><div class="rp-prog"><i style="width:${width}%"></i></div></div></div>
      <p class="small rp-warm">בחרת לעשות משהו אחר במקום סיגריה. זה בדיוק האימון.</p>
    </div>
    <div class="sos-foot"><button class="btn primary" data-act="replace-home" style="width:100%">${icon('growth', 20)}חזרה להיום</button>
      <button class="btn text" data-act="replace-undo" style="margin:10px auto 0">נרשם בטעות · ביטול</button></div>
  </div>`;
}

function mineRow(a) {
  const sub = a.custom ? '<span class="d">פעולה משלי</span>' : '';
  return `<div class="rp-mrow" data-id="${esc(a.id)}">${grip()}${emo(a.emoji, 'tile')}<span class="tx"><span class="t">${esc(a.label)}</span>${sub}</span><button class="rm" data-act="replace-remove" data-id="${esc(a.id)}" aria-label="הסרה מהרשימה">${icon('close', 14, 'var(--c-ink-3)')}</button></div>`;
}

function previewChips(actions) {
  return actions.map((a) => `<span class="rp-chip">${emo(a.emoji)}<span>${esc(a.label)}</span></span>`).join('');
}

export function replaceScreen() {
  const actions = st.replacements || [];
  const n = actions.length;
  const full = !canAdd(actions);
  const short = n > 0 && n < REPLACE_MIN;
  const hint = short
    ? (REPLACE_MIN - n === 1 ? 'עוד פעולה אחת כדי שהן יופיעו במסך הנשימה.' : `עוד ${REPLACE_MIN - n} פעולות כדי שהן יופיעו במסך הנשימה.`)
    : 'אפשר לגרור כדי לשנות את הסדר. הראשונה מופיעה למעלה במסך הנשימה.';
  return `<div class="screen rp-list" data-scroll>
    <div class="appbar"><div class="rp-back">${iconBtn()}<div class="ttl">במקום סיגריה</div></div></div>
    <div class="pad">
      <p class="lead rp-intro">מה עושים כשבא לעשן? בוחרים 3 עד 5 פעולות. הן יופיעו ככפתורים במסך הנשימה, ונגיעה אחת רושמת שהחשק\u00A0עבר.</p>
      <div class="rp-lh"><span>הפעולות שלי</span><span class="c">${ltr(n)} מתוך ${ltr(REPLACE_MAX)}</span></div>
      <div class="rp-mlist" data-rp-list>${actions.map(mineRow).join('')}</div>
      <p class="rp-hint">${hint}</p>
      <button class="bx-new rp-add" data-act="replace-add" ${full ? 'disabled' : ''}>${icon('plus', 18, 'var(--c-hill)', 2)}הוספת פעולה</button>
      ${actions.length ? `<div class="rp-prev"><span class="eyebrow">כך זה ייראה במסך הנשימה</span><div class="rp-prev-chips">${previewChips(actions)}</div></div>` : ''}
    </div>
    ${replaceSheet()}
  </div>`;
}

function iconBtn() {
  return `<button class="iconbtn" data-act="replace-back" aria-label="חזרה">${icon('chevron', 16)}</button>`;
}

function replaceSheet() {
  if (ui.replaceSheet === 'library') return librarySheet();
  if (ui.replaceSheet === 'custom') return customSheet();
  return '';
}

function librarySheet() {
  const draft = ui.replaceDraft || [];
  const n = draft.length;
  const blocked = n > 0 && n < REPLACE_MIN;
  const label = blocked
    ? 'בוחרים לפחות 3'
    : n === 0
      ? 'סיום'
      : `סיום · ${n === 1 ? 'פעולה אחת' : `${n} פעולות`} ברשימה`;
  const customs = draft.filter((a) => a.custom);
  const customRows = customs.length
    ? `<div class="rp-cat">פעולות שלי</div><div class="rp-liblist">${customs.map((a) => `<button class="rp-lib on" data-act="replace-toggle" data-custom="1" data-id="${esc(a.id)}">${emo(a.emoji, 'tile')}<span class="t">${esc(a.label)}</span><span class="mk on">${icon('check', 14, 'var(--c-bg)', 2.6)}</span></button>`).join('')}</div>`
    : '';
  const cats = PRESET_GROUPS.map((g) => `<button data-act="replace-cat" data-cat="${esc(g.id)}" class="${ui.replaceCat === g.id ? 'on' : ''}">${esc(g.title)}</button>`).join('');
  const groups = PRESET_GROUPS.map((g) => {
    const items = g.items.map((item) => {
      const on = draft.some((a) => a.presetId === item.id);
      const mark = on
        ? `<span class="mk on">${icon('check', 14, 'var(--c-bg)', 2.6)}</span>`
        : `<span class="mk">${icon('plus', 14, 'var(--c-hill)', 2.2)}</span>`;
      return `<button class="rp-lib ${on ? 'on' : ''}" data-act="replace-toggle" data-id="${esc(item.id)}">${emo(item.emoji, 'tile')}<span class="t">${esc(item.label)}</span>${mark}</button>`;
    }).join('');
    return `<div class="rp-cat" id="rp-cat-${esc(g.id)}">${esc(g.title)}</div><div class="rp-liblist">${items}</div>`;
  }).join('');
  const finishLabel = blocked || n === 0 || n === 1
    ? label
    : `סיום · ${ltr(n)} פעולות ברשימה`;
  return `<div class="dim" data-act="replace-sheet-off"></div><div class="panel rp-sheet" role="dialog" aria-modal="true" aria-label="רעיונות מוכנים"><div class="grab"></div>
    <div class="rp-sheet-scroll">
      <div class="rp-sheet-hd"><div><div class="h1">רעיונות מוכנים</div><p class="lead">בוחרים מה שמתאים, או כותבים פעולה משלך.</p></div><span class="rp-count">${ltr(`${n}/${REPLACE_MAX}`)}</span></div>
      <button class="bx-new rp-custom" data-act="replace-custom" ${canAdd(draft) ? '' : 'disabled'}>${icon('pen', 17, 'var(--c-hill)')}פעולה משלי</button>
      ${customRows}
      <div class="rp-cats">${cats}</div>
      ${groups}
    </div>
    <div class="rp-sheet-foot"><button class="btn primary ${blocked ? 'dis' : ''}" data-act="replace-finish" ${blocked ? 'disabled' : ''} style="width:100%"><span>${finishLabel}</span></button></div>
  </div>`;
}

function customSheet() {
  const emoji = REPLACE_EMOJIS.includes(ui.replaceEmoji) ? ui.replaceEmoji : REPLACE_EMOJIS[0];
  const name = clipShown(ui.replaceName || '');
  const msg = checkText(name, 'action');
  const ready = !!name.trim() && !msg;
  const grid = REPLACE_EMOJIS.map((e) => `<button type="button" data-act="replace-emoji" data-emoji="${e}" class="${e === emoji ? 'on' : ''}" aria-label="${e}" aria-pressed="${e === emoji}">${e}</button>`).join('');
  const preview = name.trim() || 'הפעולה שלך';
  return `<div class="dim" data-act="replace-sheet-off"></div><div class="panel rp-sheet rp-custom-sheet" role="dialog" aria-modal="true" aria-label="פעולה משלי"><div class="grab"></div>
    <div class="h1">פעולה משלי</div>
    <p class="lead">משהו שעוזר לך לעבור את החשק, במילים שלך.</p>
    <div class="rp-cprev">${emo(emoji, 'big')}<span data-rp-preview class="${name.trim() ? '' : 'empty'}">${esc(preview)}</span></div>
    <div class="field"><label for="rp-name">שם הפעולה</label><div class="input rp-input ${msg ? 'bad' : ''}"><input id="rp-name" maxlength="${28}" value="${esc(name)}" placeholder="למשל: לנגן בגיטרה" autocomplete="off"><span class="cnt">${ltr(`<span data-rp-count>${[...name].length}/28</span>`)}</span></div>${msg ? `<p class="ob-err" role="alert">${esc(msg)}</p>` : ''}</div>
    <div class="field"><label>אייקון</label><div class="rp-egrid">${grid}</div></div>
    <button class="btn primary ${ready ? '' : 'dis'}" data-act="replace-custom-add" ${ready ? '' : 'disabled'} style="width:100%;margin-top:22px">הוספה לרשימה</button>
    <button class="btn text" data-act="replace-custom-cancel" style="margin:12px auto 0">ביטול</button>
  </div>`;
}

function clipShown(raw) {
  return [...String(raw)].slice(0, 28).join('');
}

export function journalReplaceSection() {
  const actions = st.replacements || [];
  const { rows, max, total } = journalRows(st);
  if (!actions.length && !total) {
    return `<section class="rp-j" id="rp-journal">
      <div class="rp-j-hd"><div class="h2">במקום סיגריה</div></div>
      <div class="rp-jempty"><div class="rp-emos">${emo('💻')}${emo('🚶')}${emo('📞')}</div><div class="tx"><div class="t">עוד לא בחרת פעולות</div><p>כאן יופיע כמה פעמים כל פעולה עזרה לך.</p></div></div>
      <button class="btn ghost rp-pick" data-act="replace-open" data-from="journal">${icon('plus', 18, 'var(--c-hill)', 2)}לבחור פעולות</button>
    </section>`;
  }
  if (!total) {
    return `<section class="rp-j" id="rp-journal">
      <div class="rp-j-hd"><div class="h2">במקום סיגריה</div><button class="rp-edit" data-act="replace-open" data-from="journal">לעריכה</button></div>
      <div class="rp-jempty"><div class="rp-emos">${emo('💻')}${emo('🚶')}${emo('📞')}</div><div class="tx"><div class="t">עוד לא נרשם חשק שעבר</div><p>נגיעה על פעולה במסך הנשימה תופיע כאן.</p></div></div>
    </section>`;
  }
  const progress = milestoneFor(total);
  const width = Math.round(progress.ratio * 100);
  const sum = total === 1
    ? 'גברת על החשק <b>פעם אחת</b> עם הפעולות שלך.'
    : `גברת על החשק <b>${ltr(total)} פעמים</b> עם הפעולות שלך.`;
  const list = rows.map((row) => {
    const pct = Math.max(6, Math.round(row.n / max * 100));
    const times = row.n === 1 ? 'פעם אחת' : `${ltr(row.n)} פעמים`;
    const tag = row.removed ? ' <span class="tag">הוסרה מהרשימה</span>' : '';
    return `<div class="rp-trow ${row.removed ? 'off' : ''}">${emo(row.emoji, 'tile')}<div class="tx"><div class="ln"><span class="t">${esc(row.label)}${tag}</span><span class="n">${times}</span></div><div class="rp-bar"><i style="width:${pct}%"></i></div></div></div>`;
  }).join('');
  const ach = progress.done
    ? `<div class="t">הישג ${achName(progress.at)}</div><div class="d">שלושים פעמים שבחרת משהו אחר</div>`
    : `<div class="t">בדרך להישג ${achName(progress.at)}</div><div class="d">${leftPhrase(progress.left)}, ומקבלים אותו</div>`;
  return `<section class="rp-j" id="rp-journal">
    <div class="rp-j-hd"><div class="h2">במקום סיגריה</div><button class="rp-edit" data-act="replace-open" data-from="journal">לעריכה</button></div>
    <p class="rp-j-sum">${sum}</p>
    <div class="rp-trows">${list}</div>
    <div class="rp-jach">${spot('medal', 36)}<div class="tx">${ach}<div class="rp-prog"><i style="width:${width}%"></i></div></div></div>
  </section>`;
}

/** Drag the grip to reorder. The row moves in the DOM; the list is saved on release. */
export function bindReplaceDrag() {
  const list = document.querySelector('[data-rp-list]');
  if (!list || list.dataset.dragBound) return;
  list.dataset.dragBound = '1';
  let dragging = null;
  const rows = () => [...list.querySelectorAll(':scope > [data-id]')];
  list.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest('[data-drag]');
    if (!handle) return;
    const row = handle.closest('[data-id]');
    if (!row) return;
    dragging = row.dataset.id;
    row.classList.add('dragging');
    try { handle.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    e.preventDefault();
  });
  list.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const all = rows();
    const over = all.find((r) => {
      if (r.dataset.id === dragging) return false;
      const b = r.getBoundingClientRect();
      return e.clientY >= b.top && e.clientY <= b.bottom;
    });
    if (!over) return;
    const from = all.findIndex((r) => r.dataset.id === dragging);
    const to = all.findIndex((r) => r === over);
    if (from < 0 || to < 0 || from === to) return;
    st.replacements = moveAction(st.replacements, from, to);
    const node = all[from];
    if (from < to) over.after(node);
    else over.before(node);
  });
  const end = () => {
    if (!dragging) return;
    dragging = null;
    list.querySelectorAll('.dragging').forEach((el) => el.classList.remove('dragging'));
    if (canPersist()) save();
  };
  list.addEventListener('pointerup', end);
  list.addEventListener('pointercancel', end);
}
