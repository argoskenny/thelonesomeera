import { DefaultLoadingManager } from 'three';
import { loadSignSheet } from './city-atlas.js';
import { Shift } from './shift.js';
import { spawn } from './world.js';
import { makeView } from './view.js';
import { StreetAudio } from './audio.js';
import { createUI } from './ui.js';
import { edges, signalState } from './traffic-simulation.js';

const root = document.getElementById('app'),
  canvas = document.getElementById('world'),
  cover = document.getElementById('cover');
const boot = document.getElementById('boot'),
  query = new URLSearchParams(location.search);
// The two editions have one rule set, record and settings. Older saves remain valid.
const storageKey = 'hell-rider-taipei.v1';
if (globalThis.__hrtArt) {
  DefaultLoadingManager.setURLModifier((url) => {
    const asset = new URL(url, document.baseURI).pathname.split('/').slice(-2).join('/');
    return globalThis.__hrtArt[asset] ?? url;
  });
}
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey)) || {};
    return {
      edition: data.edition === 1 ? 1 : 2,
      best: Number.isFinite(data.best) ? Math.max(0, data.best) : 0,
      settings: {
        sound: data.settings?.sound !== false,
        shake: data.settings?.shake !== false,
        quality: data.settings?.quality === 'low' ? 'low' : 'high',
      },
    };
  } catch {
    return {};
  }
}
function init() {
  const audio = new StreetAudio(),
    keys = new Set(),
    frameSamples = [];
  const saved = load();
  let edition = saved.edition ?? 2;
  let braking = false;
  function build(edition) {
    const next = makeView(canvas, { realistic: edition === 2 });
    DefaultLoadingManager.onLoad = () => {
      next.renderer.shadowMap.needsUpdate = true;
    };
    return next;
  }
  let view = build(edition);
  function seed() {
    return query.has('seed')
      ? Number(query.get('seed')) >>> 0
      : crypto.getRandomValues(new Uint32Array(1))[0];
  }
  const state = new Shift({
    ...saved,
    traffic: view.traffic,
    solids: view.solids,
    seed: seed(),
    onEvent: (event) => {
      audio.event(event);
      if (event === 'delivery' || event === 'over') save();
    },
  });
  let instant = true,
    lastMode = '',
    accumulator = 0,
    manualClock = false;
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ edition, best: state.best, settings: state.settings }));
    } catch {}
  }
  function selectEdition(value) {
    if (state.mode !== 'title') return;
    edition = value;
    root.dataset.edition = String(edition);
    ui.setEdition(edition);
    save();
  }
  function prepareEdition() {
    if (view.realistic === (edition === 2)) return;
    view.dispose();
    view = build(edition);
    state.traffic = view.traffic;
    state.solids = view.solids;
  }
  function begin() {
    audio.unlock();
    keys.clear();
    prepareEdition();
    state.start(seed());
    instant = true;
    accumulator = 0;
    render(0);
    audio.event('accept');
  }
  const actions = {
    selectEdition,
    start: begin,
    restart: begin,
    interact: () => state.interact(),
    skip: () => state.skip(),
    marketRoute: (choice) => state.chooseMarketRoute(choice),
    availability: () => state.availability(),
    finish: () => state.finish(),
    pause: () => {
      state.pause();
      keys.clear();
    },
    resume: () => {
      state.resume();
      keys.clear();
    },
    menu: () => {
      state.mode = 'title';
      state.mapOpen = false;
      keys.clear();
      save();
    },
    survey: () => {
      if (['ride', 'paused'].includes(state.mode)) {
        state.survey = !state.survey;
        keys.clear();
        instant = true;
      }
    },
    focusLandmark: (id) => view.survey.focusLandmark(id),
    toggleMap: () => {
      if (state.mode === 'ride' && !state.survey) {
        state.mapOpen = !state.mapOpen;
        keys.clear();
      }
    },
    settings: (partial) => {
      Object.assign(state.settings, partial);
      audio.enabled = state.settings.sound;
      audio.unlock();
      save();
    },
  };
  const ui = createUI(root, actions);
  root.dataset.edition = String(edition);
  ui.setEdition(edition);
  let previousPad = [];
  function controls() {
    let pad;
    try {
      pad = Array.from(navigator.getGamepads?.() || []).find(Boolean);
    } catch {}
    const axis = pad?.axes[0] || 0,
      btn = (i) => pad?.buttons[i]?.value || 0;
    const pressed = [btn(0), btn(2), btn(8), btn(9), btn(1), btn(4), btn(14) || axis < -.6, btn(15) || axis > .6];
    if (!document.querySelector('.hr-sheet:not([hidden])') && !state.survey) {
      if (state.mode === 'title') {
        if (pressed[6] && !previousPad[6]) selectEdition(1);
        if (pressed[7] && !previousPad[7]) selectEdition(2);
      }
      if (pressed[0] && !previousPad[0]) {
        if (state.mode === 'title' || state.mode === 'over') begin();
        else if (state.mode === 'ride') state.interact();
      }
      if (pressed[1] && !previousPad[1]) state.skip();
      if (pressed[2] && !previousPad[2]) actions.toggleMap();
      if (pressed[3] && !previousPad[3]) state.mode === 'paused' ? actions.resume() : actions.pause();
      if (pressed[5] && !previousPad[5]) actions.marketRoute();
      if (pressed[4] && !previousPad[4]) audio.event('horn');
    }
    previousPad = pressed;
    const left = keys.has('ArrowLeft') || keys.has('KeyA') || ui.touch.left;
    const right = keys.has('ArrowRight') || keys.has('KeyD') || ui.touch.right;
    return {
      gas: Math.max(+(keys.has('KeyW') || keys.has('ArrowUp') || !!ui.touch.gas), btn(7)),
      brake: Math.max(+(keys.has('KeyS') || keys.has('ArrowDown') || !!ui.touch.brake), btn(6)),
      left: left ? 1 : axis < -0.13 ? -axis : btn(14),
      right: right ? 1 : axis > 0.13 ? axis : btn(15),
    };
  }
  const gameKeys = new Set([
    'Digit1',
    'Digit2',
    'KeyW',
    'KeyC',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowLeft',
    'ArrowUp',
    'ArrowRight',
    'ArrowDown',
    'Space',
    'Enter',
    'KeyE',
    'KeyX',
    'KeyF',
    'KeyM',
    'KeyR',
    'Escape',
    'KeyP',
  ]);
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || !gameKeys.has(e.code)) return;
    if (
      (e.code === 'Enter' || e.code === 'Space') &&
      e.target instanceof HTMLElement &&
      e.target.closest('button, a[href]')
    )
      return;
    e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (state.survey || (e.code === 'KeyC' && ['ride', 'paused'].includes(state.mode))) {
      if (e.code === 'Escape' || e.code === 'KeyC' || e.code === 'KeyP') actions.survey();
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (state.mapOpen) actions.toggleMap();
      else if (state.mode === 'ride') actions.pause();
      else if (state.mode === 'paused') actions.resume();
    } else if (state.mode === 'title' || state.mode === 'over') {
      if (e.code === 'Enter') begin();
      else if (state.mode === 'title') {
        if (['Digit1', 'ArrowLeft', 'KeyA'].includes(e.code)) selectEdition(1);
        if (['Digit2', 'ArrowRight', 'KeyD'].includes(e.code)) selectEdition(2);
      }
    } else if (state.mode === 'ride') {
      if (e.code === 'KeyR') actions.marketRoute();
      if (e.code === 'KeyM') actions.toggleMap();
      if (!state.mapOpen) {
        if (e.code === 'KeyE' || e.code === 'Enter') state.interact();
        if (e.code === 'KeyX' && !state.offline) state.skip();
        if (e.code === 'KeyF') state.availability();
        if (e.code === 'Space') audio.event('horn');
      }
    }
    ui.render(state);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  function loseFocus() {
    keys.clear();
    if (state.mode === 'ride') actions.pause();
  }
  window.addEventListener('blur', loseFocus);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) loseFocus();
  });
  function render(dt) {
    if (lastMode !== state.mode) {
      cover.hidden = state.mode !== 'title';
      canvas.style.visibility = state.mode === 'title' ? 'hidden' : 'visible';
      lastMode = state.mode;
    }
    if (state.mode !== 'title') view.draw(state, dt, instant, braking);
    else {
      // Decode the selected artwork and warm the starting cells behind the
      // cover, even when the previous shift ended on the far side of town.
      prepareEdition();
      view.streaming.update(spawn);
    }
    instant = false;
    ui.render(state);
  }
  const fixed = 1 / 60;
  let last = performance.now(),
    audioClock = 0;
  function frame(now) {
    const elapsed = Math.max(0, (now - last) / 1000);
    last = now;
    const dt = Math.min(elapsed, 0.12),
      input = controls(),
      active = state.mode === 'ride' && !state.mapOpen && !state.survey;
    braking = active && input.brake > .05;
    if (active && !manualClock) {
      accumulator += dt;
      while (accumulator >= fixed) {
        state.tick(fixed, input);
        accumulator -= fixed;
      }
      if (frameSamples.length >= 600) frameSamples.shift();
      if (elapsed > 0) frameSamples.push(elapsed * 1000);
    } else accumulator = 0;
    audioClock += dt;
    if (audioClock > 0.055) {
      audio.enabled = state.settings.sound;
      audio.update(state.player.speed, input.gas, active, state.shiftTime);
      audio.traffic(view.traffic.actors, state.player, active);
      audioClock = 0;
    }
    render(dt);
    requestAnimationFrame(frame);
  }
  if (query.has('qa')) {
    // Deterministic control of the same fixed-step loop for reproducible playthroughs.
    // No position, health, order, or economy setters are exposed.
    window.riderQA = {
      // A roadside camera can document the same live actors without moving the courier.
      streetPhoto: ({ eye, target, fov = 52 }) => {
        const camera = view.camera.clone();
        camera.position.fromArray(eye);
        camera.lookAt(...target);
        camera.fov = fov;
        camera.updateProjectionMatrix();
        view.updateCity(0, state.shiftTime, { x: target[0], z: target[2] }, { immediate: true });
        view.traffic.present({ x: target[0], z: target[2] }, camera);
        view.renderFrom(camera, state, true);
        const photo = canvas.toDataURL('image/jpeg', 0.93);
        render(0);
        return photo;
      },
      approach: (edgeId) => {
        const actors = view.traffic.actors.filter((a) => a.kind !== 'pedestrian' && a.edge?.id === edgeId);
        return {
          time: state.shiftTime,
          phase: edges[edgeId] ? signalState(edges[edgeId], view.traffic.time) : null,
          actors: actors.map((a) => ({
            id: a.id,
            kind: a.kind,
            x: a.x,
            z: a.z,
            along: a.d,
            side: a.offset,
            speed: a.speed,
            state: a.state,
            length: a.length,
            turning: !!a.turn,
          })),
        };
      },
      snapshot: () => ({
        edition,
        mapType: 'arcade',
        mode: state.mode,
        survey: state.survey,
        offline: state.offline,
        player: { ...state.player },
        hearts: state.hearts,
        completed: state.completed,
        failed: state.failed,
        income: state.income,
        score: state.score,
        rating: state.rating,
        order: structuredClone(state.order),
        route: structuredClone(state.route),
        lastDelivery: state.lastDelivery && { ...state.lastDelivery },
        markets: structuredClone(view.traffic.marketState ?? []),
        market: state.market?.id ?? null,
        marketChoice: state.marketChoice,
        marketOptions: structuredClone(state.marketOptions),
        camera: view.camera.position.toArray(),
        trafficStats: { ...view.traffic.stats },
        trafficRender: { ...view.traffic.renderStats },
        cityStreaming: { ...view.streaming.stats },
        street: state.street,
        near: state.near,
        mapOpen: state.mapOpen,
        hit: state.hit,
        notice: state.notice,
        shiftTime: state.shiftTime,
        timeLeft: state.timeLeft,
        meters: state.meters,
        actors: view.traffic.actors.map(({ id, x, z, kind, heading, speed, width, length, variant }) => ({
          id,
          x,
          z,
          kind,
          heading,
          speed,
          width,
          length,
          variant,
        })),
        calls: view.renderer.info.render.calls,
        triangles: view.renderer.info.render.triangles,
      }),
      fixedClock: (enabled) => {
        manualClock = enabled;
        accumulator = 0;
      },
      step: (count, input) => {
        if (!manualClock) return;
        for (let i = 0; i < Math.min(count, 600); i++) state.tick(fixed, input);
        render(fixed);
      },
      frameTimes: () => [...frameSamples],
      resetSamples: () => {
        frameSamples.length = 0;
      },
    };
  }
  boot.remove();
  render(0);
  requestAnimationFrame(frame);
}
loadSignSheet()
  .catch((error) => console.warn('Shop artwork unavailable', error))
  .then(init)
  .catch((error) => {
    console.error(error);
    boot.textContent = '街景載入失敗，請重新整理並確認瀏覽器已啟用 WebGL 2。';
  });
