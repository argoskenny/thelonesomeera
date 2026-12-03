import test from 'node:test';
import assert from 'node:assert/strict';
import { playRouteStep, routeMusic } from '../src/route-music.js';
import { LEVELS } from '../src/levels.js';

test('every playable route has a distinct complete score that loops on its downbeat', () => {
  const songs = new Set();
  for (const level of LEVELS) {
    const track = routeMusic[level.id], cells = track.bars[0].length;
    assert.equal(track.roots.length, track.bars.length);
    assert.match(track.bass, /^[058.]{16}$/);
    for (const bar of track.bars) {
      assert.equal(bar.length, cells);
      assert.match(bar, /^[0-9.-]+$/);
    }
    function notesAt(step) {
      const notes = [];
      playRouteStep(track, step, 1, null, (_, time, hz, length, volume) => {
        assert(hz > 0 && length > 0 && volume > 0);
        notes.push([time, hz, length, volume]);
      }, midi => 440 * 2 ** ((midi - 69) / 12), (_, time, length, volume, hz, type) => {
        assert(hz > 0 && length > 0 && volume > 0);
        notes.push([time, hz, length, volume, type]);
      });
      return notes;
    }
    const end = cells * 2 * track.bars.length;
    songs.add(JSON.stringify(Array.from({ length: end }, (_, step) => notesAt(step))));
    assert.deepEqual(notesAt(end), notesAt(0));
  }
  assert.equal(songs.size, LEVELS.length);
});
