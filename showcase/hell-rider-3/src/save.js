import { LEVELS } from './levels.js';

export const MAIN_ROUTE_COUNT = 5;
const mainRoutesCleared = (records) =>
  LEVELS.slice(0, MAIN_ROUTE_COUNT).every((l) => records[l.id]?.clear);
export const SAVE_KEY = 'hell-rider-3.arcade.v1';
const numeric = (value, low, high, fallback) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : fallback;
export function loadSave(storage, reduceMotion = false) {
  let data;
  try {
    data = JSON.parse(storage.getItem(SAVE_KEY));
  } catch {
    /* Storage can be unavailable in private windows. */
  }
  if (!data || typeof data !== 'object') data = {};
  const s = data.settings || {},
    records = {};
  for (const { id: i, distance } of LEVELS) {
    const v = data.records?.[i];
    if (v && typeof v === 'object')
      records[i] = {
        distance: numeric(v.distance, 0, distance, 0),
        lives: Math.floor(numeric(v.lives, 0, 3, 0)),
        clear: v.clear === true,
      };
  }
  return {
    unlocked: mainRoutesCleared(records)
      ? LEVELS.length
      : Math.floor(numeric(data.unlocked, 1, MAIN_ROUTE_COUNT, 1)),
    records,
    settings: {
      music: numeric(s.music, 0, 1, 0.34),
      ambient: numeric(s.ambient, 0, 1, 0.58),
      sfx: numeric(s.sfx, 0, 1, 0.72),
      muted: s.muted === true,
      developerMode: s.developerMode === true,
      reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : reduceMotion,
      quality: ['auto', 'low', 'high'].includes(s.quality) ? s.quality : 'auto',
    },
  };
}
export function finishRun(save, sim) {
  const id = sim.level.id,
    old = save.records[id] || {},
    won = sim.status === 'won';
  // Previewing the secret stage does not advance campaign progress.
  if (id === LEVELS.length && save.unlocked < id) return;
  save.records[id] = {
    distance: Math.max(old.distance || 0, Math.min(sim.level.distance, Math.floor(sim.player.z))),
    lives: Math.max(old.lives || 0, won ? sim.player.lives : 0),
    clear: Boolean(old.clear || won),
  };
  if (won) {
    save.unlocked = mainRoutesCleared(save.records)
      ? LEVELS.length
      : Math.max(save.unlocked, Math.min(MAIN_ROUTE_COUNT, id + 1));
  }
}
