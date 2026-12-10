import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DAY } from '../src/calc.js';
import { blank } from '../src/model.js';
import {
  LINES,
  MILESTONE_DAYS,
  activeLineIndex,
  breakLine,
  isMilestoneDay,
  lineIndex,
  lineText,
  milestoneLabel,
  nextLineIndex,
  nextMilestoneDay,
  normalizeStyle,
  shareMoneyText,
  smokeFreeDays,
  spotName,
  wreathCaption,
  wreathLayout,
  wreathTotal,
} from '../src/share-lines.js';

const poolFile = new URL('../../design/share/src/lines.txt', import.meta.url);

test('the line pool is the twenty design lines, in order', () => {
  const file = readFileSync(poolFile, 'utf8').trim().split('\n');
  assert.equal(LINES.length, 20);
  assert.deepEqual(LINES, file);
});

test('the default line is pool[days % 20], and משפט אחר steps once', () => {
  assert.equal(lineIndex(0), 0);
  assert.equal(lineIndex(20), 0);
  assert.equal(lineIndex(30), 10);
  assert.equal(lineText(20), LINES[0]);
  assert.equal(lineText(30), LINES[10]);
  assert.equal(lineText(20, 4), LINES[4]);
  assert.equal(nextLineIndex(20), 1);
  assert.equal(nextLineIndex(30, 10), 11);
  assert.equal(nextLineIndex(19, 19), 0);
  assert.equal(lineIndex(5, -1), 19);
  assert.equal(activeLineIndex(20, 4, 20), 4);
  assert.equal(activeLineIndex(21, 4, 20), lineIndex(21));
  assert.equal(activeLineIndex(20, null, 20), 0);
});

test('a line breaks at the first sentence mark only', () => {
  assert.equal(breakLine(LINES[0]), 'היום לא עישנתי.\nזה כל הסיפור, וזה מספיק.');
  assert.equal(breakLine(LINES[10]), 'הכסף נשאר בכיס,\nוהבוקר נשאר שלי.');
  assert.equal(breakLine(LINES[3]).includes('\n'), false);
});

test('milestone days are exactly 1, 3, 7, 14, 30, 100, 182 and 365', () => {
  assert.deepEqual(MILESTONE_DAYS.filter(isMilestoneDay), MILESTONE_DAYS);
  for (const d of [0, 2, 4, 6, 8, 13, 15, 20, 29, 31, 99, 101, 181, 183, 364, 366]) {
    assert.equal(isMilestoneDay(d), false, String(d));
  }
  assert.equal(milestoneLabel(1), 'יום ראשון');
  assert.equal(milestoneLabel(30), 'חודש');
  assert.equal(milestoneLabel(365), 'שנה');
  assert.equal(milestoneLabel(20), '');
  assert.equal(nextMilestoneDay(0), 1);
  assert.equal(nextMilestoneDay(20), 30);
  assert.equal(nextMilestoneDay(30), 100);
  assert.equal(nextMilestoneDay(365), null);
  assert.equal(nextMilestoneDay(400), null);
});

test('the wreath holds one leaf per day up to the next milestone, and today is apricot', () => {
  assert.equal(wreathTotal(20), 30);
  assert.equal(wreathTotal(30), 30);
  assert.equal(wreathTotal(31), 100);
  assert.equal(wreathTotal(365), 365);
  const day20 = wreathLayout(20);
  assert.equal(day20.leaves.length, 30);
  assert.equal(day20.leaves.filter((l) => l.done).length, 20);
  assert.equal(day20.leaves[19].name, 'apricot');
  assert.equal(day20.leaves[19].today, true);
  assert.equal(day20.leaves[20].name, 'paper');
  assert.equal(day20.left, 10);
  const day30 = wreathLayout(30);
  assert.equal(day30.leaves.every((l) => l.done), true);
  assert.equal(day30.leaves[29].name, 'apricot');
  assert.equal(wreathCaption(20), 'כל עלה הוא יום · עוד 10 עלים לחודש');
  assert.equal(wreathCaption(30), 'חודש. כל העלים במקום.');
  assert.equal(wreathCaption(400), 'כל עלה הוא יום');
});

test('style C rotates spots, and a milestone uses the medal', () => {
  assert.equal(spotName(20), 'lungs');
  assert.equal(spotName(30), 'medal');
  assert.equal(spotName(0), 'sprout');
  assert.equal(normalizeStyle('A'), 'A');
  assert.equal(normalizeStyle('nope'), 'B');
  assert.equal(normalizeStyle(undefined), 'B');
});

test('money is written with a space and the shekel on the right', () => {
  assert.equal(shareMoneyText(760), '760 ₪');
  assert.equal(shareMoneyText(1140), '1,140 ₪');
  assert.equal(shareMoneyText(759.6), '760 ₪');
});

test('smoke-free days are whole days since quit', () => {
  const st = blank();
  st.settings.quitAt = 0;
  assert.equal(smokeFreeDays(st, 20 * DAY), 20);
  assert.equal(smokeFreeDays(st, 20 * DAY + 5 * 3600e3), 20);
  assert.equal(smokeFreeDays(blank(), DAY), 0);
});
