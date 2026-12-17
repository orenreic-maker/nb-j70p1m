import re, json, os
C = 'current'
OUT = 'proto/mock'

def load(name):
    h = open(f'{C}/{name}.html').read()
    h = re.sub(r'<script[^>]*src="/@vite/client"></script>', '', h)
    h = re.sub(r'<script type="module" src="/src/main.js"></script>', '', h)
    h = h.replace('<head>', '<head><base href="/">').replace('</head>', '<link rel="stylesheet" href="/mock/replace.css"><script>addEventListener("load",()=>setTimeout(()=>document.body.dataset.ready=1,300))</script></head>')
    return h

def between(h, start, end):
    i = h.find(start); j = h.find(end, i)
    assert i >= 0 and j >= 0, (start, end)
    return h[i:j]

# ---------- icons ----------
def svg(p, size=18, color='currentColor', sw=1.7):
    return f'<svg class="ic" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p}</svg>'
IC = {
 'plus': '<path d="M12 5v14M5 12h14"/>',
 'check': '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 'chev': '<path d="M15 5l-7 7 7 7"/>',
 'grip': '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',
 'close': '<path d="M6 6l12 12M18 6 6 18"/>',
 'leaf': '<path d="M12 21V10.5"/><path d="M12 12.5C7 12.5 4.5 9.6 4.5 4.5c5 0 7.5 3 7.5 8Zm0-1c0-4.3 2.4-6.5 7.5-6.5 0 4.3-2.5 6.5-7.5 6.5Z"/><path d="M7 21h10"/>',
 'pen': '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/>',
}

# ---------- presets ----------
PRESETS = [
 ('project', 'פרויקט אישי', [
   ('project', '💻', 'לעבוד על פרויקט'),
   ('ai', '🤖', 'לקדם משימה עם כלי AI'),
   ('side', '🛠️', 'להתקדם בפרויקט צדדי'),
   ('learn', '📚', 'ללמוד משהו חדש, עשר דקות'),
   ('write', '✍️', 'לכתוב רעיון או רשימה'),
 ]),
 ('money', 'כסף וסידורים', [
   ('bills', '🧾', 'לסדר חשבונות'),
   ('supplier', '🔁', 'לבדוק החלפת ספק'),
   ('save', '💰', 'למצוא דרך לחסוך כסף'),
   ('invest', '📈', 'לבדוק השקעות'),
   ('papers', '🗂️', 'לסדר מסמכים או מיילים'),
 ]),
 ('body', 'גוף', [
   ('walk', '🚶', 'לצאת להליכה קצרה'),
   ('water', '💧', 'לשתות כוס מים לאט'),
   ('stretch', '🤸', 'למתוח את הגוף'),
   ('stairs', '🪜', 'לעלות ולרדת במדרגות'),
   ('teeth', '🪥', 'לצחצח שיניים'),
 ]),
 ('hands', 'ידיים', [
   ('puzzle', '🧩', 'לפתור חידה או פאזל'),
   ('craft', '🧶', 'לעשות משהו עם הידיים'),
   ('draw', '🖍️', 'לצייר או לקשקש'),
   ('cook', '🍳', 'להכין משהו לאכול או לשתות'),
   ('tidy', '🧹', 'לסדר פינה בבית'),
 ]),
 ('people', 'אנשים', [
   ('call', '📞', 'להתקשר למישהו קרוב'),
   ('msg', '💬', 'לשלוח הודעה לחבר או לחברה'),
   ('kids', '🧸', 'לשחק עם הילדים'),
   ('dog', '🐕', 'לצאת לסיבוב עם הכלב'),
   ('help', '🤝', 'לעזור למישהו במשהו קטן'),
 ]),
 ('calm', 'רוגע', [
   ('music', '🎵', 'לשמוע שיר אחד'),
   ('read', '📖', 'לקרוא כמה עמודים'),
   ('window', '🌳', 'להסתכל החוצה דקה'),
   ('shower', '🚿', 'מקלחת קצרה'),
   ('tea', '🍵', 'להכין תה ולשתות לאט'),
 ]),
]
P = {pid: (e, t, cat) for cid, cat, items in PRESETS for pid, e, t in items}
json.dump([{'id': c, 'title': t, 'items': [{'id': i, 'emoji': e, 'label': l} for i, e, l in its]} for c, t, its in PRESETS], open('src/presets.json', 'w'), ensure_ascii=False, indent=1)

def emo(e, cls=''):
    return f'<span class="emo {cls}" aria-hidden="true">{e}</span>'

MINE = [('project', 12), ('bills', 7), ('walk', 5), ('call', 3)]
CUSTOM = ('🎸', 'לנגן בגיטרה', 2)

# ---------- 1. SOS ----------
def act_btn(e, label):
    return f'<button class="rp-act">{emo(e)}<span class="t">{label}</span></button>'

def sos_actions(items, edit='לעריכה'):
    return f'''<div class="rp-sec">
      <div class="rp-hd"><span class="h2">במקום סיגריה</span><button class="rp-edit">{edit}</button></div>
      <p class="rp-sub">נגיעה אחת על מה שעשית, והחשק נרשם כגל שעבר.</p>
      <div class="rp-acts">{''.join(act_btn(e, t) for e, t in items)}</div>
    </div>'''

def sos_page(section):
    h = load('sos')
    h = h.replace('class="sos-screen screen"', 'class="sos-screen screen rp"')
    # drop reason + tip rows
    i = h.find('<div class="why">'); j = h.find('<div class="sos-foot">')
    assert i > 0 and j > i
    h = h[:i] + section + '\n    </div>\n    ' + h[j:]
    return h

acts4 = [(P[p][0], P[p][1]) for p, n in MINE]
open(f'{OUT}/01-sos.html', 'w').write(sos_page(sos_actions(acts4)))
acts5 = acts4 + [(CUSTOM[0], CUSTOM[1])]
open(f'{OUT}/01b-sos-5.html', 'w').write(sos_page(sos_actions(acts5)))

empty = f'''<div class="rp-sec">
      <div class="rp-hd"><span class="h2">במקום סיגריה</span></div>
      <div class="rp-empty">
        <div class="rp-emos">{emo('💻')}{emo('🚶')}{emo('📞')}</div>
        <div class="t">מה עושים במקום סיגריה?</div>
        <p>בוחרים 3 עד 5 דברים שעוזרים לעבור את החשק. הם יופיעו כאן ככפתורים.</p>
        <button class="btn ghost rp-pick">{svg(IC['plus'], 18, 'var(--c-hill)', 2)}לבחור פעולות</button>
      </div>
    </div>'''
open(f'{OUT}/07-sos-empty.html', 'w').write(sos_page(empty))

# ---------- 2. confirmation ----------
h = load('sos')
h = h.replace('class="sos-screen screen"', 'class="sos-screen screen rp rp-done"')
leaves = ''.join(f'<img class="rp-leaf l{i}" src="/art/leaves/{n}.png" alt="" style="{s}">' for i, (n, s) in enumerate([
  ('leaf-sage', 'left:34px;top:118px;width:26px;transform:rotate(-35deg)'),
  ('leaf-apricot', 'right:40px;top:96px;width:24px;transform:rotate(40deg)'),
  ('leaf-mid', 'left:70px;top:236px;width:20px;transform:rotate(70deg)'),
  ('leaf-hill', 'right:64px;top:250px;width:22px;transform:rotate(-60deg)'),
  ('leaf-paper', 'right:118px;top:70px;width:16px;transform:rotate(15deg)'),
]))
body = f'''<div class="sos-screen screen rp rp-done">
  <div class="topbar rp-done-top"><button class="iconbtn" aria-label="סגירה">{svg(IC['close'], 16)}</button></div>
  <div class="rp-hero">
    {leaves}
    <div class="rp-halo"></div>
    <div class="rp-disc">{emo('💻', 'big')}</div>
    <div class="rp-check">{svg(IC['check'], 20, '#F6EFE3', 2.6)}</div>
  </div>
  <div class="rp-done-body">
    <div class="eyebrow" style="color:var(--c-hill)">נרשם · במקום סיגריה</div>
    <div class="h-display rp-done-h">עוד גל שעבר</div>
    <p class="lead rp-done-p">במקום סיגריה: <b>לעבוד על פרויקט</b></p>
    <div class="rp-tally">
      <div class="rp-tally-n"><bdi dir="ltr">12</bdi></div>
      <div class="rp-tally-t">פעמים שהפעולה הזו עזרה לך</div>
    </div>
    <div class="rp-ach">
      <img class="spot" src="/art/spots/spot-medal.webp" width="40" height="40" alt="">
      <div><div class="t">עוד <bdi dir="ltr">3</bdi> פעמים להישג ״במקום סיגריה · 15״</div><div class="rp-prog"><i style="width:80%"></i></div></div>
    </div>
    <p class="small rp-warm">בחרת לעשות משהו אחר במקום סיגריה. זה בדיוק האימון.</p>
  </div>
  <div class="sos-foot"><button class="btn primary" style="width:100%">{svg(IC['leaf'], 20)}חזרה להיום</button>
    <button class="btn text" style="margin:10px auto 0">נרשם בטעות · ביטול</button></div>
</div>'''
h = re.sub(r'<div class="sos-screen screen.*?</div></div>\s*</body>', body + '</div>\n</body>', h, flags=re.S)
open(f'{OUT}/02-confirm.html', 'w').write(h)

# ---------- 3. settings list ----------
BACK = '<button class="iconbtn" aria-label="חזרה"><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg></button>'
def shell_page(inner, cls=''):
    h = load('bedit')
    h = re.sub(r'<div class="screen bx-ed-screen".*</div></div>\s*</body>', inner + '</div>\n</body>', h, flags=re.S)
    return h

def mine_row(e, label, custom=False):
    return f'''<div class="rp-mrow"><span class="grip">{svg(IC['grip'], 18, 'var(--c-ink-3)')}</span>{emo(e, 'tile')}<span class="tx"><span class="t">{label}</span>{'<span class="d">פעולה משלי</span>' if custom else ''}</span><button class="rm" aria-label="הסרה מהרשימה">{svg(IC['close'], 14, 'var(--c-ink-3)')}</button></div>'''

def list_screen(rows, count_label, add_disabled=False, overlay=''):
    return f'''<div class="screen rp-list" data-scroll><div class="appbar"><div style="display:flex;align-items:center;gap:10px">{BACK}<div class="ttl">במקום סיגריה</div></div></div>
  <div class="pad">
    <p class="lead rp-intro">מה עושים כשבא לעשן? בוחרים 3 עד 5 פעולות. הן יופיעו ככפתורים במסך הנשימה, ונגיעה אחת רושמת שהחשק עבר.</p>
    <div class="rp-lh"><span>הפעולות שלי</span><span class="c"><bdi dir="ltr">{count_label}</bdi></span></div>
    <div class="rp-mlist">{rows}</div>
    <p class="rp-hint">אפשר לגרור כדי לשנות את הסדר. הראשונה מופיעה למעלה במסך הנשימה.</p>
    <button class="bx-new rp-add" {'disabled' if add_disabled else ''}>{svg(IC['plus'], 18, 'var(--c-hill)', 2)}הוספת פעולה</button>
    <div class="rp-prev"><span class="eyebrow">כך זה ייראה במסך הנשימה</span><div class="rp-prev-chips">{''.join(f'<span class="rp-chip">{emo(e)}<span>{l}</span></span>' for e, l in PREVIEW)}</div></div>
  </div>{overlay}</div>'''

rows4 = ''.join(mine_row(P[p][0], P[p][1]) for p, n in MINE)
PREVIEW = [(P[p][0], P[p][1]) for p, n in MINE]
open(f'{OUT}/03-settings-list.html', 'w').write(shell_page(list_screen(rows4, '4 מתוך 5')))

# library sheet
def lib_item(pid, e, label, on=False):
    mark = f'<span class="mk on">{svg(IC["check"], 14, "#F6EFE3", 2.6)}</span>' if on else f'<span class="mk">{svg(IC["plus"], 14, "var(--c-hill)", 2.2)}</span>'
    return f'<button class="rp-lib {"on" if on else ""}">{emo(e, "tile")}<span class="t">{label}</span>{mark}</button>'

cats = ''.join(f'<button class="{"on" if i == 0 else ""}">{t}</button>' for i, (c, t, its) in enumerate(PRESETS))
groups = ''
for c, t, its in PRESETS:
    groups += f'<div class="rp-cat">{t}</div><div class="rp-liblist">' + ''.join(lib_item(pid, e, l, pid in ('project', 'bills')) for pid, e, l in its) + '</div>'
library = f'''<div class="dim"></div><div class="panel rp-sheet"><div class="grab"></div>
  <div class="rp-sheet-hd"><div><div class="h1">רעיונות מוכנים</div><p class="lead" style="margin-top:4px">בוחרים מה שמתאים, או כותבים פעולה משלך.</p></div><span class="rp-count"><bdi dir="ltr">4/5</bdi></span></div>
  <button class="bx-new rp-custom">{svg(IC['pen'], 17, 'var(--c-hill)')}פעולה משלי</button>
  <div class="rp-cats">{cats}</div>
  {groups}
  <div class="rp-sheet-foot"><button class="btn primary" style="width:100%">סיום · 4 פעולות ברשימה</button></div>
</div>'''
open(f'{OUT}/04-library.html', 'w').write(shell_page(list_screen(rows4, '4 מתוך 5', overlay=library)))

# custom sheet
EMOJIS = ['🎸','🎹','🎨','📷','⚽','🚴','🏊','🧑‍💻','📝','🛒','🪴','🧴','🧠','🙏','🎲','🧃']
emoji_grid = ''.join(f'<button class="{"on" if e == "🎸" else ""}">{e}</button>' for e in EMOJIS)
custom = f'''<div class="dim"></div><div class="panel rp-sheet rp-custom-sheet"><div class="grab"></div>
  <div class="h1">פעולה משלי</div>
  <p class="lead" style="margin-top:4px">משהו שעוזר לך לעבור את החשק, במילים שלך.</p>
  <div class="rp-cprev">{emo('🎸', 'big')}<span>לנגן בגיטרה</span></div>
  <div class="field"><label>שם הפעולה</label><div class="input rp-input"><span>לנגן בגיטרה</span><span class="cnt"><bdi dir="ltr">12/28</bdi></span></div></div>
  <div class="field"><label>אייקון</label><div class="rp-egrid">{emoji_grid}</div></div>
  <button class="btn primary" style="width:100%;margin-top:22px">הוספה לרשימה</button>
  <button class="btn text" style="margin:12px auto 0;display:flex">ביטול</button>
</div>'''
rows5 = rows4 + mine_row(CUSTOM[0], CUSTOM[1], True)
PREVIEW = [(P[p][0], P[p][1]) for p, n in MINE] + [(CUSTOM[0], CUSTOM[1])]
open(f'{OUT}/05-custom.html', 'w').write(shell_page(list_screen(rows5, '5 מתוך 5', add_disabled=True, overlay=custom)))

# settings main with new row
h = load('settings')
row = f'''<button class="srow" data-act="set" data-set="replace"><span class="tx"><span class="t" id="rp-setrow">במקום סיגריה</span><span class="h">פעולות שעוזרות לעבור את החשק</span></span><span class="v">4 פעולות</span><svg class="ic" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-ink-3)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg></button>'''
i = h.find('<button class="srow" data-act="set" data-set="breaths">')
j = h.find('</button>', i) + len('</button>')
assert i > 0
h = h[:j] + '\n' + row + h[j:]
open(f'{OUT}/03b-settings.html', 'w').write(h)

# ---------- 4. journal ----------
def tally_row(e, label, n, mx, removed=False):
    pct = round(n / mx * 100)
    times = 'פעם אחת' if n == 1 else f'<bdi dir="ltr">{n}</bdi> פעמים'
    return f'''<div class="rp-trow {'off' if removed else ''}">{emo(e, 'tile')}<div class="tx"><div class="ln"><span class="t">{label}{' <span class="tag">הוסרה מהרשימה</span>' if removed else ''}</span><span class="n">{times}</span></div><div class="bar"><i style="width:{pct}%"></i></div></div></div>'''

def journal_section():
    rows = tally_row('💻', 'לעבוד על פרויקט', 12, 12) + tally_row('🧾', 'לסדר חשבונות', 7, 12) + tally_row('🚶', 'לצאת להליכה קצרה', 5, 12) + tally_row('📞', 'להתקשר למישהו קרוב', 3, 12)
    return f'''<section class="rp-j">
      <div class="rp-j-hd"><div class="h2">במקום סיגריה</div><button class="rp-edit">לעריכה</button></div>
      <p class="rp-j-sum">גברת על החשק <b><bdi dir="ltr">27</bdi> פעמים</b> עם הפעולות שלך.</p>
      <div class="rp-trows">{rows}</div>
      <div class="rp-jach"><img class="spot" src="/art/spots/spot-medal.webp" width="36" height="36" alt=""><div class="tx"><div class="t">בדרך להישג ״במקום סיגריה · 30״</div><div class="d">עוד <bdi dir="ltr">3</bdi> פעמים, ומקבלים אותו</div><div class="rp-prog"><i style="width:90%"></i></div></div></div>
    </section>'''

def journal_empty():
    return f'''<section class="rp-j">
      <div class="rp-j-hd"><div class="h2">במקום סיגריה</div></div>
      <div class="rp-jempty"><div class="rp-emos">{emo('💻')}{emo('🚶')}{emo('📞')}</div><div class="tx"><div class="t">עוד לא בחרת פעולות</div><p>כאן יופיע כמה פעמים כל פעולה עזרה לך.</p></div></div>
      <button class="btn ghost rp-pick" style="width:100%">{svg(IC['plus'], 18, 'var(--c-hill)', 2)}לבחור פעולות</button>
    </section>'''

def journal_page(sec):
    h = load('journal')
    i = h.find('<div class="pk-sec" style="padding-top:8px"><div class="h2" style="font-size:15px">הישגים</div>')
    assert i > 0
    return h[:i] + sec + h[i:]

open(f'{OUT}/06-journal.html', 'w').write(journal_page(journal_section()))
open(f'{OUT}/08-journal-empty.html', 'w').write(journal_page(journal_empty()))
