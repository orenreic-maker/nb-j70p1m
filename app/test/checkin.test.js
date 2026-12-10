import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, checkinStreak } from '../src/calc.js';
import { checkinTapToast, craveFieldHeading, craveSliderLabel } from '../src/checkin.js';
import { applyCheckin, blank } from '../src/model.js';

test('a mood tap from the check-in names the real streak', () => {
  const st = blank();
  const evening = new Date(2026, 11, 10, 21, 0, 0).getTime();
  applyCheckin(st, { now: evening - 3 * DAY, mood: 2, crave: 5, note: 'ישן' });
  applyCheckin(st, { now: evening, mood: 4, crave: 0, note: '' });
  const streak = checkinStreak(st, evening);
  assert.equal(st.checkins.length, 2);
  assert.equal(streak, 1);
  assert.equal(checkinTapToast(streak), 'נשמר ✓ · רצף של יום אחד');
  assert.notEqual(checkinTapToast(st.checkins.length), checkinTapToast(streak));

  applyCheckin(st, { now: evening - DAY, mood: 3, crave: 4, note: '' });
  assert.equal(checkinStreak(st, evening), 2);
  assert.equal(checkinTapToast(checkinStreak(st, evening)), 'נשמר ✓ · רצף 2 ימים');
  assert.equal(checkinTapToast(14), 'נשמר ✓ · רצף 14 ימים');
});

test('one day uses the singular toast and two days keep the count', () => {
  assert.equal(checkinTapToast(1), 'נשמר ✓ · רצף של יום אחד');
  assert.equal(checkinTapToast(2), 'נשמר ✓ · רצף 2 ימים');
});

test('the journal craving slider is optional and updates the same day', () => {
  assert.equal(craveSliderLabel(), 'לא חובה');
  assert.equal(craveFieldHeading(), 'עוצמת החשק היום · לא חובה');

  const st = blank();
  const morning = new Date(2026, 11, 10, 9, 30, 0).getTime();
  const evening = new Date(2026, 11, 10, 21, 5, 0).getTime();
  const first = applyCheckin(st, { now: morning, mood: 4, crave: 0, note: '' });
  const saved = applyCheckin(st, { now: evening, mood: 4, crave: 7, note: 'אחרי הקפה' });
  assert.equal(st.checkins.length, 1);
  assert.equal(saved.id, first.id);
  assert.equal(st.checkins[0].t, morning);
  assert.equal(st.checkins[0].mood, 4);
  assert.equal(st.checkins[0].crave, 7);
  assert.equal(st.checkins[0].note, 'אחרי הקפה');

  applyCheckin(st, { now: new Date(2026, 11, 11, 21, 0, 0).getTime(), mood: 3, crave: 2, note: '' });
  assert.equal(st.checkins.length, 2);
  assert.equal(st.checkins[0].crave, 7);
});
