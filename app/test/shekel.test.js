import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEALTH, HOME_TITLE, homeHealthTitle } from '../src/health.js';
import { WEEK_EMPTY, ils, weekMoneyLine, weekStoneLine, weekWaveLine } from '../src/calc.js';
import { numLine } from '../src/numline.js';

function textOf(html) {
  return html.replace(/<[^>]+>/g, '').replace(/\u00A0/g, ' ');
}

test('a shekel is never glued to a digit', () => {
  const samples = [
    numLine({ kind: 'inline', int: '177', unit: '₪' }),
    numLine({ kind: 'inline', int: '1.63', unit: '₪', wordsBefore: 'חיסכון של ', wordsAfter: ' כל שעה' }),
    numLine({ kind: 'inline', int: '1,550', unit: '₪' }),
    numLine({ kind: 'hero', int: '1,550', dec: '.00', unit: '₪' }),
    numLine({ kind: 'grow', int: '180,000', unit: '₪' }),
    weekMoneyLine(177),
    weekMoneyLine(1550.4),
    ils(180000, 0),
  ];
  for (const sample of samples) {
    const text = textOf(sample);
    assert.doesNotMatch(text, /\d₪|₪\d/, text);
    assert.match(text, /\d ₪/, text);
  }
  assert.equal(weekMoneyLine(177), 'מתחילת השבוע נחסכו 177 ₪');
  assert.equal(weekMoneyLine(1550), 'מתחילת השבוע נחסכו 1,550 ₪');
});

test('week sentences state the scope and hide zeros', () => {
  assert.equal(WEEK_EMPTY, 'עוד לא נרשם חשק השבוע. כשירשם, יופיע כאן הגרף.');
  assert.equal(weekWaveLine(0), '');
  assert.equal(weekWaveLine(1), 'גל אחד עבר השבוע');
  assert.equal(weekWaveLine(3), '3 גלים עברו השבוע');
  assert.equal(weekStoneLine(0), '');
  assert.equal(weekStoneLine(1), 'אבן דרך חדשה בגוף השבוע');
  assert.equal(weekStoneLine(8), '8 אבני דרך חדשות בגוף השבוע');
});

test('every body milestone has a short home title', () => {
  for (const item of HEALTH) {
    const short = homeHealthTitle(item);
    assert.ok(HOME_TITLE[item.id], `${item.id} needs a short home title`);
    assert.equal(short, HOME_TITLE[item.id]);
    assert.ok(short.length < item.title.length || short.length <= 28, `${item.id} short is not shorter`);
    assert.ok(!short.includes('…') && !short.includes('...'), short);
  }
  assert.equal(homeHealthTitle(null), 'הגוף');
});
