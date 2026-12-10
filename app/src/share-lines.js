import { DAY, ils, moneyAt, prevMoney } from './calc.js';

/** The twenty daily lines. Gender-neutral, stable for a whole day. */
export const LINES = [
  'היום לא עישנתי. זה כל הסיפור, וזה מספיק.',
  'החשק בא, החשק הלך. ואני עדיין כאן.',
  'לא צריך לנצח את כל החיים. רק את היום.',
  'הבוקר הקפה הריח פשוט כמו קפה.',
  'פעם ספרתי סיגריות. היום סופרים ימים.',
  'עוד יום שהריאות קיבלו חופש.',
  'הגוף שם לב לכל יום כזה, גם כשאני לא.',
  'גל של חשק נמשך כמה דקות. היום הוא עבר.',
  'יש דברים שמשתנים לאט. הנשימה היא אחד מהם.',
  'המדרגות לקומה השלישית כבר פחות מפחידות.',
  'הכסף נשאר בכיס, והבוקר נשאר שלי.',
  'גם הימים הקשים נספרו. במיוחד הם.',
  'אפשר להתגעגע, ועדיין לא לחזור.',
  'יום ועוד יום. ככה זה נבנה.',
  'השקט שאחרי החשק נעים יותר ממה שחשבתי.',
  'קמתי בבוקר בלי לחפש מצית.',
  'זה לא חייב להיות מושלם. רק להמשיך.',
  'עשיתי היום טובה קטנה לעצמי של עוד עשר שנים.',
  'הריח של הגשם חזר אליי.',
  'מי שעובר את זה איתי, ממשיכים ביחד.',
];

export const MILESTONE_DAYS = [1, 3, 7, 14, 30, 100, 182, 365];

export const MILESTONE_LABEL = {
  1: 'יום ראשון',
  3: '3 ימים',
  7: 'שבוע',
  14: 'שבועיים',
  30: 'חודש',
  100: '100 ימים',
  182: 'חצי שנה',
  365: 'שנה',
};

export const STYLES = ['A', 'B', 'C'];

export const STYLE_NAME = { A: 'נוף', B: 'זר', C: 'משפט' };

/** Spot that style C rotates through. A milestone swaps this for the medal. */
export const SPOTS = ['sprout', 'breath', 'moon', 'heart', 'goal', 'jar', 'lungs'];

const LEAF_CYCLE = ['hill', 'sage', 'mid'];

function wholeDays(days) {
  const n = Math.floor(Number(days) || 0);
  return n > 0 ? n : 0;
}

export function smokeFreeDays(st, t) {
  const q = st?.settings?.quitAt;
  if (q == null || t == null) return 0;
  return Math.floor(Math.max(0, t - q) / DAY);
}

export function isMilestoneDay(days) {
  return Object.prototype.hasOwnProperty.call(MILESTONE_LABEL, wholeDays(days)) && MILESTONE_DAYS.includes(wholeDays(days));
}

export function milestoneLabel(days) {
  return isMilestoneDay(days) ? MILESTONE_LABEL[wholeDays(days)] : '';
}

/** The next wreath target after this day, or null once the year is closed. */
export function nextMilestoneDay(days) {
  const d = wholeDays(days);
  return MILESTONE_DAYS.find((n) => n > d) ?? null;
}

export function normalizeStyle(style) {
  return STYLES.includes(style) ? style : 'B';
}

/** Default is pool[days % 20]. An explicit index is the line "משפט אחר" landed on. */
export function lineIndex(days, shareLine = null) {
  const n = LINES.length;
  const base = wholeDays(days) % n;
  if (shareLine == null || shareLine === '') return base;
  const i = Number(shareLine);
  if (!Number.isInteger(i)) return base;
  return ((i % n) + n) % n;
}

/** A shuffle belongs to the day it was chosen. A new day returns to the pool default. */
export function activeLineIndex(days, shareLine, shareLineDay) {
  const d = wholeDays(days);
  if (shareLine == null || shareLineDay !== d) return lineIndex(d, null);
  return lineIndex(d, shareLine);
}

export function lineText(days, shareLine = null) {
  return LINES[lineIndex(days, shareLine)];
}

export function nextLineIndex(days, shareLine = null) {
  return (lineIndex(days, shareLine) + 1) % LINES.length;
}

/**
 * Break only at the first sentence mark, so a comma later in the line stays put.
 * "היום לא עישנתי. זה כל הסיפור, וזה מספיק." stays two lines.
 */
export function breakLine(text) {
  return String(text ?? '').replace(/([.,]) /, '$1\n');
}

export function spotName(days, milestone = isMilestoneDay(days)) {
  if (milestone) return 'medal';
  return SPOTS[wholeDays(days) % SPOTS.length];
}

/** How many leaves the wreath is drawing: the day itself on a milestone, otherwise the next one. */
export function wreathTotal(days) {
  const d = wholeDays(days);
  if (isMilestoneDay(d)) return d;
  return nextMilestoneDay(d) ?? d;
}

export function wreathLayout(days) {
  const d = wholeDays(days);
  const total = Math.max(1, wreathTotal(d));
  const cx = 540;
  const cy = 915;
  const R = 300;
  const leaves = [];
  for (let i = 0; i < total; i += 1) {
    const a = -90 - (i / total) * 360;
    const rad = (a * Math.PI) / 180;
    const done = i < d;
    const today = i === d - 1;
    const h = done ? 96 : 78;
    leaves.push({
      i,
      name: today ? 'apricot' : done ? LEAF_CYCLE[i % 3] : 'paper',
      done,
      today,
      x: cx + R * Math.cos(rad),
      y: cy + R * Math.sin(rad),
      tilt: a + 90 - 52 + (i % 2 ? 6 : -6),
      w: h * 210 / 366,
      h,
    });
  }
  return { total, cx, cy, R, leaves, left: Math.max(0, total - d) };
}

export function shareMoney(st, t) {
  return (moneyAt(st, t) || 0) + (prevMoney(st) || 0);
}

/** "760 ₪" — a space, and the shekel on the right of the digits. */
export function shareMoneyText(amount) {
  return ils(Math.max(0, Math.round(Number(amount) || 0)), 0);
}

/** Caption under the wreath. Past the last milestone there is no next target to name. */
export function wreathCaption(days) {
  const d = wholeDays(days);
  const label = milestoneLabel(d);
  if (label) return `${label}. כל העלים במקום.`;
  const { total, left } = wreathLayout(d);
  const next = MILESTONE_LABEL[total];
  if (!next) return 'כל עלה הוא יום';
  return `כל עלה הוא יום · עוד ${left} עלים ל${next}`;
}
