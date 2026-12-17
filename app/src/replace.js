import { uid } from './calc.js';
import groups from './data/replace-presets.json' with { type: 'json' };

/** Personal replacement actions. A configured set is empty, or 3–5. */
export const REPLACE_MIN = 3;
export const REPLACE_MAX = 5;
export const REPLACE_NAME_MAX = 28;

/** One of these, and only these, may sit on a custom action. */
export const REPLACE_EMOJIS = ['🎸', '🎹', '🎨', '📷', '⚽', '🚴', '🏊', '🧑‍💻', '📝', '🛒', '🪴', '🧴', '🧠', '🙏', '🎲', '🧃'];

/** Milestones on the replacement-actions track. */
export const REPLACE_MILESTONES = [15, 30];

export const PRESET_GROUPS = groups;

const PRESET_BY_ID = new Map();
for (const group of groups) {
  for (const item of group.items) PRESET_BY_ID.set(item.id, { ...item, group: group.id });
}

export function presetById(id) {
  return PRESET_BY_ID.get(id) || null;
}

export function clipLabel(raw) {
  return [...String(raw ?? '')].slice(0, REPLACE_NAME_MAX).join('');
}

/** 0 means "not chosen yet". 3, 4 and 5 are a configured set. Anything else is refused. */
export function acceptCount(n) {
  return n === 0 || (n >= REPLACE_MIN && n <= REPLACE_MAX);
}

export function actionsReady(actions) {
  const n = actions?.length || 0;
  return n >= REPLACE_MIN && n <= REPLACE_MAX;
}

export function canAdd(actions) {
  return (actions?.length || 0) < REPLACE_MAX;
}

/**
 * Once a set is configured, removing stays inside 3–5.
 * A short imported list (1–2) can still shrink.
 */
export function canRemove(actions) {
  const n = actions?.length || 0;
  if (n > REPLACE_MIN) return true;
  return n > 0 && n < REPLACE_MIN;
}

function copyActions(actions) {
  return (actions || []).map((a) => ({ ...a }));
}

export function addPreset(actions, presetId) {
  const list = copyActions(actions);
  if (list.length >= REPLACE_MAX) return { ok: false, reason: 'max', actions: list };
  const preset = presetById(presetId);
  if (!preset) return { ok: false, reason: 'missing', actions: list };
  if (list.some((a) => a.presetId === preset.id)) return { ok: false, reason: 'dup', actions: list };
  list.push({
    id: uid(),
    presetId: preset.id,
    emoji: preset.emoji,
    label: preset.label,
    custom: false,
  });
  return { ok: true, actions: list };
}

export function addCustom(actions, emoji, name) {
  const list = copyActions(actions);
  if (list.length >= REPLACE_MAX) return { ok: false, reason: 'max', actions: list };
  const label = clipLabel(name).trim();
  if (!label) return { ok: false, reason: 'empty', actions: list };
  if ([...String(name ?? '').trim()].length > REPLACE_NAME_MAX) return { ok: false, reason: 'name', actions: list };
  if (!REPLACE_EMOJIS.includes(emoji)) return { ok: false, reason: 'emoji', actions: list };
  list.push({ id: uid(), presetId: null, emoji, label, custom: true });
  return { ok: true, actions: list };
}

export function removeAction(actions, id) {
  const list = copyActions(actions);
  if (!list.some((a) => a.id === id)) return { ok: false, reason: 'missing', actions: list };
  if (!canRemove(list)) return { ok: false, reason: 'min', actions: list };
  return { ok: true, actions: list.filter((a) => a.id !== id) };
}

export function moveAction(actions, from, to) {
  const list = copyActions(actions);
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
  return list;
}

export function logReplacement(st, actionId, t) {
  const action = (st.replacements || []).find((a) => a.id === actionId);
  if (!action) return null;
  const when = Number.isFinite(+t) ? +t : Date.now();
  const wave = {
    id: uid(),
    t: when,
    won: true,
    dur: 0,
    intensity: 5,
    triggers: [],
    note: '',
  };
  st.cravings = st.cravings || [];
  st.cravings.push(wave);
  const entry = {
    id: uid(),
    t: when,
    actionId: action.id,
    emoji: action.emoji,
    label: action.label,
    waveId: wave.id,
  };
  st.replacementLogs = st.replacementLogs || [];
  st.replacementLogs.push(entry);
  return entry;
}

export function undoReplacement(st, logId) {
  const entry = (st.replacementLogs || []).find((l) => l.id === logId);
  if (!entry) return false;
  st.replacementLogs = st.replacementLogs.filter((l) => l.id !== logId);
  if (entry.waveId) st.cravings = (st.cravings || []).filter((c) => c.id !== entry.waveId);
  return true;
}

export function tallyFor(st, actionId) {
  return (st.replacementLogs || []).filter((l) => l.actionId === actionId).length;
}

export function totalBeaten(st) {
  return (st.replacementLogs || []).length;
}

/** Progress toward the next of 15 and 30. `ratio` is total / milestone, matching the mock bars. */
export function milestoneFor(total) {
  const n = Math.max(0, total || 0);
  const next = REPLACE_MILESTONES.find((m) => n < m) || null;
  if (!next) return { next: null, at: REPLACE_MILESTONES[REPLACE_MILESTONES.length - 1], left: 0, ratio: 1, done: true };
  return { next, at: next, left: next - n, ratio: n / next, done: false };
}

/** Logged rows, busiest first. A removed action keeps its tally and is marked. */
export function journalRows(st) {
  const actions = st.replacements || [];
  const logs = st.replacementLogs || [];
  const byId = new Map();
  for (const log of logs) {
    const key = log.actionId || `gone:${log.label}`;
    let row = byId.get(key);
    if (!row) {
      row = { actionId: log.actionId, emoji: log.emoji, label: log.label, n: 0, removed: false };
      byId.set(key, row);
    }
    row.n += 1;
    row.emoji = log.emoji;
    row.label = log.label;
  }
  for (const row of byId.values()) {
    const live = actions.find((a) => a.id === row.actionId);
    row.removed = !live;
    if (live) {
      row.emoji = live.emoji;
      row.label = live.label;
    }
  }
  const rows = [...byId.values()].sort((a, b) => b.n - a.n || String(a.label).localeCompare(String(b.label), 'he'));
  return { rows, max: rows[0]?.n || 1, total: logs.length };
}

function cleanEmoji(raw) {
  const emoji = String(raw ?? '');
  if (!emoji || [...emoji].length > 8) return '';
  return emoji;
}

export function cleanReplacements(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const preset = item.presetId ? presetById(String(item.presetId)) : null;
    if (item.presetId && !preset) continue;
    if (preset && seen.has(preset.id)) continue;
    const emoji = preset ? preset.emoji : cleanEmoji(item.emoji);
    const label = (preset ? preset.label : clipLabel(item.label)).trim();
    if (!label || !emoji) continue;
    if (!preset && !REPLACE_EMOJIS.includes(emoji)) continue;
    if (preset) seen.add(preset.id);
    out.push({
      id: String(item.id || uid()),
      presetId: preset ? preset.id : null,
      emoji,
      label,
      custom: !preset,
    });
    if (out.length >= REPLACE_MAX) break;
  }
  return out;
}

export function cleanLogs(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const label = clipLabel(item.label).trim();
    const emoji = cleanEmoji(item.emoji);
    const t = +item.t;
    if (!label || !emoji || !Number.isFinite(t)) continue;
    const row = {
      id: String(item.id || uid()),
      t,
      actionId: String(item.actionId || ''),
      emoji,
      label,
    };
    if (item.waveId) row.waveId = String(item.waveId);
    out.push(row);
  }
  return out;
}
