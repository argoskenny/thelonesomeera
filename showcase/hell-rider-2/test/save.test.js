import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSave, finishRun } from '../src/save.js';
test('bad storage and malformed options recover with safe values', () => {
  assert.equal(
    loadSave({
      getItem() {
        throw new Error('denied');
      },
    }).unlocked,
    1,
  );
  const s = loadSave(
    {
      getItem: () =>
        JSON.stringify({
          unlocked: 99,
          settings: { music: 'loud', quality: '?', ambient: -1 },
          records: { 2: 'bad' },
        }),
    },
    true,
  );
  assert.equal(s.unlocked, 5);
  assert.equal(s.settings.quality, 'auto');
  assert.equal(s.settings.ambient, 0);
  assert.equal(s.settings.reducedMotion, true);
  assert.equal(s.records[2], undefined);
});
test('wins unlock the next stage, losses and poorer replays preserve best results', () => {
  const s = loadSave(null),
    level = { id: 1, distance: 800 };
  finishRun(s, { level, status: 'lost', player: { z: 78, lives: 0 } });
  assert.equal(s.unlocked, 1);
  finishRun(s, { level, status: 'won', player: { z: 800, lives: 3 } });
  assert.equal(s.unlocked, 2);
  finishRun(s, { level, status: 'lost', player: { z: 93, lives: 0 } });
  assert.deepEqual(s.records[1], { distance: 800, lives: 3, clear: true });
});

test('old five-stage saves reveal the hidden stage only after all main routes are clear', () => {
  const legacy = { unlocked: 5, records: {} };
  for (let id = 1; id <= 5; id++) legacy.records[id] = { clear: true, lives: 2, distance: 800 };
  const restore = () => loadSave({ getItem: () => JSON.stringify(legacy) });
  assert.equal(restore().unlocked, 6);
  delete legacy.records[3];
  legacy.unlocked = 6;
  assert.equal(restore().unlocked, 5);
  const s = restore();
  finishRun(s, { level: { id: 3, distance: 1200 }, status: 'won', player: { z: 1200, lives: 1 } });
  assert.equal(s.unlocked, 6);
});

test('the hidden stage survives a reload and a timeout does not set its completion flag', () => {
  const s = loadSave(null);
  for (let id = 1; id <= 5; id++) {
    finishRun(s, { level: { id, distance: 800 }, status: 'won', player: { z: 800, lives: 2 } });
    assert.equal(s.unlocked, id + 1);
  }
  const level = { id: 6, distance: 3000 };
  finishRun(s, { level, status: 'lost', player: { z: 1980, lives: 2 } });
  const restore = () => loadSave({ getItem: () => JSON.stringify(s) });
  assert.equal(restore().unlocked, 6);
  assert.deepEqual(restore().records[6], { distance: 1980, lives: 0, clear: false });
  finishRun(s, { level, status: 'won', player: { z: 3000, lives: 1 } });
  assert.deepEqual(restore().records[6], { distance: 3000, lives: 1, clear: true });
  assert.equal(restore().unlocked, 6);
});

test('developer mode persists as a preference and a preview win does not unlock campaign routes', () => {
  const original = loadSave(null);
  assert.equal(original.settings.developerMode, false);
  original.settings.developerMode = true;
  const save = loadSave({ getItem: () => JSON.stringify(original) });
  assert.equal(save.settings.developerMode, true);
  finishRun(save, { level: { id: 6, distance: 3000 }, status: 'won', player: { z: 3000, lives: 3 } });
  assert.equal(save.unlocked, 1);
  assert.deepEqual(save.records, {});
});
