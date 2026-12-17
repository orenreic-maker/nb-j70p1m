import test from 'node:test';
import assert from 'node:assert/strict';
import { ACH, syncUnlocks } from '../src/achievements.js';
import { wins } from '../src/calc.js';
import { blank, migrate, parseBackup } from '../src/model.js';
import {
  PRESET_GROUPS, REPLACE_EMOJIS, REPLACE_MAX, REPLACE_MIN, REPLACE_NAME_MAX,
  acceptCount, actionsReady, addCustom, addPreset, canAdd, canRemove,
  cleanLogs, cleanReplacements, journalRows, logReplacement, milestoneFor,
  moveAction, removeAction, tallyFor, totalBeaten, undoReplacement,
} from '../src/replace.js';

const ids = PRESET_GROUPS.flatMap((g) => g.items.map((item) => item.id));

function fill(n) {
  let actions = [];
  for (const id of ids.slice(0, n)) {
    const res = addPreset(actions, id);
    assert.equal(res.ok, true, id);
    actions = res.actions;
  }
  return actions;
}

function shimStorage() {
  const memory = new Map();
  const localStorage = {
    getItem: (k) => (memory.has(k) ? memory.get(k) : null),
    setItem: (k, v) => memory.set(k, String(v)),
    removeItem: (k) => memory.delete(k),
    key: (i) => [...memory.keys()][i] ?? null,
    get length() { return memory.size; },
  };
  globalThis.localStorage = localStorage;
  globalThis.window = globalThis;
  return localStorage;
}

test('the library is 30 presets in 6 categories', () => {
  assert.equal(PRESET_GROUPS.length, 6);
  assert.equal(ids.length, 30);
  assert.equal(new Set(ids).size, 30);
  assert.equal(REPLACE_EMOJIS.length, 16);
});

test('a personal list stays inside 3 to 5', () => {
  assert.equal(acceptCount(0), true);
  assert.equal(acceptCount(2), false);
  assert.equal(acceptCount(3), true);
  assert.equal(acceptCount(5), true);
  assert.equal(acceptCount(6), false);
  assert.equal(actionsReady(fill(2)), false);
  assert.equal(actionsReady(fill(3)), true);
  assert.equal(actionsReady(fill(5)), true);

  const five = fill(5);
  assert.equal(canAdd(five), false);
  const sixth = addPreset(five, ids[5]);
  assert.equal(sixth.ok, false);
  assert.equal(sixth.reason, 'max');
  assert.equal(sixth.actions.length, 5);

  const dup = addPreset(fill(3), ids[0]);
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'dup');

  const three = fill(3);
  assert.equal(canRemove(three), false);
  const stuck = removeAction(three, three[0].id);
  assert.equal(stuck.ok, false);
  assert.equal(stuck.reason, 'min');
  assert.equal(stuck.actions.length, 3);

  const four = fill(4);
  const removed = removeAction(four, four[1].id);
  assert.equal(removed.ok, true);
  assert.equal(removed.actions.length, 3);
  assert.equal(removed.actions.some((a) => a.id === four[1].id), false);

  const moved = moveAction(four, 0, 3);
  assert.equal(moved[3].presetId, four[0].presetId);
  assert.equal(moved[0].presetId, four[1].presetId);
  assert.deepEqual(moveAction(four, 1, 1).map((a) => a.id), four.map((a) => a.id));
});

test('a custom action is one of 16 emoji and at most 28 characters', () => {
  const three = fill(3);
  const ok = addCustom(three, '🎸', 'לנגן בגיטרה');
  assert.equal(ok.ok, true);
  assert.equal(ok.actions.at(-1).custom, true);
  assert.equal(ok.actions.at(-1).label, 'לנגן בגיטרה');

  const exact = 'א'.repeat(REPLACE_NAME_MAX);
  assert.equal(addCustom(three, '📝', exact).ok, true);
  assert.equal(addCustom(three, '📝', exact + 'א').ok, false);
  assert.equal(addCustom(three, '📝', '   ').reason, 'empty');
  assert.equal(addCustom(three, '💀', 'לנגן').reason, 'emoji');
  assert.equal(addCustom(fill(REPLACE_MAX), '🎸', 'עוד אחת').reason, 'max');
  assert.equal(REPLACE_MIN, 3);
  assert.equal(REPLACE_MAX, 5);
});

test('tally, undo, and the 15 and 30 milestones', () => {
  const st = blank();
  st.replacements = fill(3);
  const first = st.replacements[0];
  const second = st.replacements[1];
  for (let i = 0; i < 12; i++) logReplacement(st, first.id, 1_000 + i);
  logReplacement(st, second.id, 2_000);
  assert.equal(tallyFor(st, first.id), 12);
  assert.equal(tallyFor(st, second.id), 1);
  assert.equal(totalBeaten(st), 13);
  const at12 = milestoneFor(12);
  assert.equal(at12.at, 15);
  assert.equal(at12.left, 3);
  assert.equal(Math.round(at12.ratio * 100), 80);

  const last = logReplacement(st, first.id, 3_000);
  logReplacement(st, first.id, 3_001);
  assert.equal(totalBeaten(st), 15);
  assert.equal(tallyFor(st, first.id), 14);
  let fresh = syncUnlocks(st, 4_000);
  assert.ok(fresh.some((item) => item.item.id === 'rp15'));
  assert.equal(st.unlocked.rp15, 4_000);
  assert.equal(st.unlocked.rp30, undefined);
  assert.ok(ACH.some((a) => a.id === 'rp15' && a.v === 15));
  assert.ok(ACH.some((a) => a.id === 'rp30' && a.v === 30));

  assert.equal(undoReplacement(st, last.id), true);
  assert.equal(tallyFor(st, first.id), 13);
  assert.equal(totalBeaten(st), 14);
  fresh = syncUnlocks(st, 5_000);
  assert.equal(st.unlocked.rp15, undefined);
  assert.equal(fresh.some((item) => item.item.id === 'rp15'), false);

  for (let i = 0; i < 16; i++) logReplacement(st, second.id, 6_000 + i);
  assert.equal(totalBeaten(st), 30);
  const done = milestoneFor(totalBeaten(st));
  assert.equal(done.done, true);
  assert.equal(done.ratio, 1);
  syncUnlocks(st, 7_000);
  assert.equal(st.unlocked.rp15, 7_000);
  assert.equal(st.unlocked.rp30, 7_000);
  const toward = milestoneFor(27);
  assert.equal(toward.at, 30);
  assert.equal(toward.left, 3);
  assert.equal(Math.round(toward.ratio * 100), 90);

  undoReplacement(st, st.replacementLogs.at(-1).id);
  syncUnlocks(st, 8_000);
  assert.equal(totalBeaten(st), 29);
  assert.equal(st.unlocked.rp30, undefined);
  assert.equal(st.unlocked.rp15, 7_000);

  const rows = journalRows(st);
  assert.equal(rows.total, 29);
  assert.equal(rows.rows[0].n >= rows.rows[1].n, true);
  assert.equal(rows.rows.find((row) => row.actionId === second.id).removed, false);
});

test('a replacement tap is also one beaten wave, and undo removes both', () => {
  const st = blank();
  st.replacements = fill(3);
  const entry = logReplacement(st, st.replacements[0].id, 1_000);
  assert.equal(wins(st), 1);
  assert.equal(st.cravings[0].won, true);
  assert.equal(entry.waveId, st.cravings[0].id);
  syncUnlocks(st, 2_000);
  assert.equal(st.unlocked.k1, 2_000);
  assert.equal(undoReplacement(st, entry.id), true);
  assert.equal(totalBeaten(st), 0);
  assert.equal(wins(st), 0);
  assert.equal(st.cravings.length, 0);
  syncUnlocks(st, 3_000);
  assert.equal(st.unlocked.k1, undefined);
  assert.equal(undoReplacement(st, 'missing'), false);
});

test('a removed action keeps its tally', () => {
  const st = blank();
  st.replacements = fill(4);
  const gone = st.replacements[3];
  logReplacement(st, gone.id, 10);
  logReplacement(st, gone.id, 11);
  st.replacements = st.replacements.filter((a) => a.id !== gone.id);
  const row = journalRows(st).rows.find((item) => item.actionId === gone.id);
  assert.equal(row.n, 2);
  assert.equal(row.removed, true);
  assert.equal(row.label, gone.label);
});

test('replacement actions persist in localStorage and round-trip through backup', async () => {
  const localStorage = shimStorage();
  const store = await import('../src/store.js');
  await store.load();
  const st = store.st;
  st.settings.quitAt = 1_700_000_000_000;
  st.onboarded = true;
  st.replacements = fill(4);
  logReplacement(st, st.replacements[0].id, 1_700_000_001_000);
  logReplacement(st, st.replacements[0].id, 1_700_000_002_000);
  const label = st.replacements[0].label;
  const actionId = st.replacements[0].id;
  await store.save();
  const stored = localStorage.getItem('CapacitorStorage.breathanew.v1');
  assert.equal(stored, store.storedJson(st));
  assert.match(stored, /replacementLogs/);

  st.replacements = [];
  st.replacementLogs = [];
  await store.load();
  const loaded = store.st;
  assert.equal(loaded.replacements.length, 4);
  assert.equal(loaded.replacements[0].label, label);
  assert.equal(loaded.replacementLogs.length, 2);
  assert.equal(loaded.replacementLogs[0].actionId, actionId);
  assert.equal(tallyFor(loaded, actionId), 2);

  const exported = JSON.stringify({ ...loaded, freezeNow: undefined }, null, 2);
  const imported = migrate(parseBackup(exported));
  assert.equal(imported.replacements.length, 4);
  assert.equal(imported.replacementLogs.length, 2);
  assert.equal(imported.replacements[0].label, label);

  const legacy = migrate({
    v: 1,
    settings: { quitAt: 10, reasons: ['לנשום'] },
    cravings: [{ t: 11, won: true }],
    unlocked: { h1: 12 },
  });
  assert.deepEqual(legacy.replacements, []);
  assert.deepEqual(legacy.replacementLogs, []);
  assert.equal(legacy.cravings.length, 1);
  assert.equal(legacy.unlocked.h1, 12);
  assert.equal(legacy.settings.quitAt, 10);
});

test('older or messy replacement data is cleaned on import', () => {
  const long = cleanReplacements([
    { id: 'long', presetId: null, emoji: '🎸', label: 'א'.repeat(40) },
    { id: 'bad', presetId: null, emoji: '💀', label: 'לא אייקון' },
    { id: 'empty', presetId: null, emoji: '🎸', label: '   ' },
  ]);
  assert.equal(long.length, 1);
  assert.equal([...long[0].label].length, 28);
  const presets = ids.slice(0, 6).map((id, i) => ({ id: `p${i}`, presetId: id, emoji: '💻', label: 'ignored' }));
  const cleaned = cleanReplacements(presets);
  assert.equal(cleaned.length, 5);
  assert.deepEqual(cleaned.map((a) => a.presetId), ids.slice(0, 5));
  const logs = cleanLogs([
    { id: 'ok', t: 5, actionId: 'p0', emoji: '💻', label: 'לעבוד על פרויקט' },
    { id: 'no', t: 'soon', actionId: 'p0', emoji: '💻', label: 'בלי זמן' },
    { emoji: '💻', label: 'בלי מזהה' },
  ]);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].label, 'לעבוד על פרויקט');
});
