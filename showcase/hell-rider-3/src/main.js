import { artUrl as asset } from './art-url.js';
import { LEVELS } from './levels.js';
import { Simulation, TICKET_INTERVAL, TICKET_LIMIT } from './simulation.js';
import { createAudio } from './audio.js';
import { icon, applyIcons, addWear } from './graphics.js';
import { loadSave, finishRun, SAVE_KEY, MAIN_ROUTE_COUNT } from './save.js';

const $ = (selector) => document.querySelector(selector);
const two = (n) => String(n).padStart(2, '0');
const formatM = (n) => Math.floor(n).toLocaleString('en-US') + ' m';
const params = new URLSearchParams(location.search),
  dev = params.get('dev') === '1';
let storage;
try {
  storage = window.localStorage;
} catch {
  /* Persistence is optional. */
}
const previewSave = dev
  ? {
      getItem() {
        return null;
      },
    }
  : storage;
const save = loadSave(previewSave, matchMedia('(prefers-reduced-motion: reduce)').matches);
const audio = createAudio();
const dialog = $('#dialog'),
  worldCanvas = $('#world'),
  pressed = new Set(),
  touches = new Map();
let selected = dev
  ? Math.max(1, Math.min(LEVELS.length, Math.trunc(Number(params.get('level'))) || 1))
  : save.unlocked;
let mode = 'menu',
  panel = '',
  backPanel = '',
  beforePause = 'playing',
  sim = null,
  world = null,
  worldPromise = null;
let count = 0,
  lastCount = 0,
  warningKey = '',
  toastTimer = 0,
  hudTimer = 0,
  loadToken = 0;
let frameId = 0,
  lastFrame = performance.now(),
  renderRequested = true,
  rafStats = [];
const settings = save.settings;
const store = () => {
  if (!dev)
    try {
      storage?.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      /* Keep session progress in memory. */
    }
};
function resetInput() {
  pressed.clear();
  touches.clear();
  document.querySelectorAll('.active[data-drive]').forEach((b) => b.classList.remove('active'));
}
function axes() {
  const held = (...keys) => keys.some((k) => pressed.has(k) || [...touches.values()].includes(k));
  return {
    steer: Number(held('KeyD', 'ArrowRight', 'right')) - Number(held('KeyA', 'ArrowLeft', 'left')),
    throttle: Number(held('KeyW', 'ArrowUp', 'gas')) - Number(held('KeyS', 'ArrowDown', 'brake')),
  };
}
function toast(message) {
  const el = $('#toast');
  el.hidden = false;
  el.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 2400);
}
function updateSettings() {
  audio.setSettings(settings);
  document.documentElement.classList.toggle('calm', settings.reducedMotion);
  for (const button of document.querySelectorAll('[data-action="sound"]')) {
    button.querySelector('[data-icon]').innerHTML = icon(settings.muted ? 'mute' : 'sound');
    button.title = settings.muted ? '開啟聲音' : '關閉聲音';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(!settings.muted));
  }
  renderRequested = true;
  store();
}
function routeOpen(id) {
  return (
    id <= save.unlocked ||
    (id === LEVELS.length && settings.developerMode) ||
    (dev && Number(params.get('level')) === id)
  );
}
function routeCount() {
  return routeOpen(LEVELS.length) ? LEVELS.length : MAIN_ROUTE_COUNT;
}
function clockTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return two(Math.floor(total / 60)) + ':' + two(total % 60);
}
function routeGrid() {
  const count = routeCount(),
    routes = LEVELS.slice(0, count);
  const unlocked = routes.filter((route) => routeOpen(route.id)).length;
  $('#routeGrid').style.setProperty('--route-count', count);
  $('#unlockDots').innerHTML = routes
    .map((l) => '<i class="' + (routeOpen(l.id) ? 'on' : '') + '"></i>')
    .join('');
  $('#unlockText').innerHTML = '已解鎖 <b>' + two(unlocked) + ' / ' + two(count) + '</b>';
  $('#routeGrid').innerHTML = routes
    .map((l) => {
      const locked = !routeOpen(l.id),
        cleared = save.records[l.id]?.clear;
      return (
        '<button class="card ' +
        (l.id === selected ? 'selected ' : '') +
        (locked ? 'locked' : '') +
        '" data-level="' +
        l.id +
        '" aria-label="第 ' +
        l.id +
        ' 關 ' +
        l.name +
        '，' +
        (locked ? '尚未解鎖' : '查看路線') +
        '"><span class="card-art" style="background-image:url(&quot;' +
        asset('stage-' + l.id + '.webp') +
        '&quot;)"><span class="card-num">STAGE ' +
        two(l.id) +
        '</span>' +
        (locked || cleared
          ? '<span class="card-lock">' +
            icon(locked ? 'lock' : 'check') +
            (locked ? '未解鎖' : '') +
            '</span>'
          : '') +
        '</span><span class="card-body"><span class="card-title">' +
        l.name +
        '</span><span class="card-meta">' +
        formatM(l.distance) +
        '<em></em><small>' +
        l.difficulty +
        '</small></span></span></button>'
      );
    })
    .join('');
}
function closeDialog() {
  if (dialog.open) dialog.close();
  panel = '';
}
function modal(name, eyebrow, title, body, actions, closable = true, art = null) {
  panel = name;
  const open = dialog.open;
  $('#dialogInner').innerHTML =
    (art ? '<div class="detail-art" style="background-image:url(&quot;' + art + '&quot;)"></div>' : '') +
    '<div class="dialog-content"><small class="modal-kicker">' +
    eyebrow +
    '</small><h2 id="modalTitle">' +
    title +
    '</h2>' +
    (closable
      ? '<button class="close" data-action="back" aria-label="關閉">' + icon('close') + '</button>'
      : '') +
    body +
    '<div class="dialog-actions">' +
    actions +
    '</div></div>';
  dialog.dataset.panel = name;
  dialog.setAttribute('aria-labelledby', 'modalTitle');
  if (!open) dialog.showModal();
  (dialog.querySelector('.primary') || dialog.querySelector('button'))?.focus({ preventScroll: true });
}
const btn = (action, title, primary = false, symbol = '') =>
  '<button data-action="' +
  action +
  '" class="' +
  (primary ? 'primary' : 'secondary') +
  '">' +
  (symbol ? icon(symbol) : '') +
  title +
  '</button>';
function routeDetail(id) {
  const l = LEVELS[id - 1],
    locked = !routeOpen(id),
    best = save.records[id];
  if (!locked) {
    selected = id;
    for (const card of document.querySelectorAll('[data-level]')) {
      card.classList.toggle('selected', Number(card.dataset.level) === id);
    }
  }
  const stats =
    '<div class="stats"><div><span>行駛距離</span><strong>' +
    formatM(l.distance) +
    '</strong></div><div><span>難度</span><strong>' +
    l.difficulty +
    '</strong></div>' +
    (l.timeLimit
      ? '<div><span>限時抵達</span><strong>' + clockTime(l.timeLimit) + '</strong></div>'
      : '') +
    (best ? '<div><span>最佳紀錄</span><strong>' + formatM(best.distance) + '</strong></div>' : '') +
    '</div>';
  modal(
    'detail',
    'STAGE ' + two(id) + ' / ' + two(routeCount()),
    l.name,
    '<p>' +
      l.description +
      '</p>' +
      stats +
      (locked ? '<p class="route-tip">通過「' + LEVELS[id - 2].name + '」後解鎖。</p>' : ''),
    locked ? btn('back', '返回選關', true) : btn('start', '開始騎乘', true, 'play'),
    true,
    asset('stage-' + id + '.webp'),
  );
}
function showHelp() {
  modal(
    'help',
    'HOW TO RIDE',
    '操作說明',
    '<p>機車會自動前進。注意車燈和巷口，避開碰撞，平安抵達終點。</p><div class="controls"><div>向左／右轉向<span><kbd>A</kbd><kbd>D</kbd> 或 <kbd>←</kbd><kbd>→</kbd></span></div><div>加速／減速<span><kbd>W</kbd><kbd>S</kbd> 或 <kbd>↑</kbd><kbd>↓</kbd></span></div><div>暫停／喇叭<span><kbd>Esc</kbd><kbd>空白</kbd></span></div></div><p>觸控時可同時按住方向與油門、煞車。道路兩側皆可行駛，跨線時小心迎面車流。</p><p>每 300 公尺有一個補血道具。受傷時騎過道具可回復一顆愛心，最多三顆。</p><p>連續逆向 2.5 秒會收到一張罰單。回到順向車道可重置讀秒，單次騎乘累積五張就會結束。</p>',
    btn('back', '知道了', true),
  );
}
function showSettings() {
  const row = (a, b) => '<label class="field"><span>' + a + '</span>' + b + '</label>';
  const slider = (k, name) =>
    row(
      name,
      '<input aria-label="' +
        name +
        '" data-setting="' +
        k +
        '" type="range" min="0" max="1" step=".01" value="' +
        settings[k] +
        '">',
    );
  modal(
    'settings',
    'OPTIONS',
    '遊戲設定',
    slider('music', '音樂') +
      slider('ambient', '環境音') +
      slider('sfx', '效果音') +
      row(
        '靜音',
        '<input data-setting="muted" type="checkbox" ' + (settings.muted ? 'checked' : '') + '>',
      ) +
      row(
        '畫質',
        '<select data-setting="quality">' +
          [
            ['auto', '自動'],
            ['high', '高'],
            ['low', '省電'],
          ]
            .map(
              ([v, t]) =>
                '<option value="' +
                v +
                '" ' +
                (settings.quality === v ? 'selected' : '') +
                '>' +
                t +
                '</option>',
            )
            .join('') +
          '</select>',
      ) +
      row(
        '減少畫面晃動',
        '<input data-setting="reducedMotion" type="checkbox" ' +
          (settings.reducedMotion ? 'checked' : '') +
          '>',
      ) +
      row(
        '開發者模式',
        '<input data-setting="developerMode" type="checkbox" ' +
          (settings.developerMode ? 'checked' : '') +
          '>',
      ),
    btn('back', '完成', true) +
      (mode === 'menu'
        ? '<button class="secondary" data-action="secretRide"' +
          (settings.developerMode ? '' : ' hidden') +
          '>直接挑戰第六關</button>'
        : ''),
  );
}
function showPause() {
  modal(
    'pause',
    'PAUSED',
    '騎乘暫停',
    '<p>' + sim.level.name + '　·　已行駛 ' + formatM(sim.player.z) + '</p>',
    btn('resume', '繼續騎乘', true, 'play') +
      btn('retry', '重新開始') +
      btn('settings', '設定') +
      btn('routes', '返回選關'),
    false,
  );
}
function pause() {
  if (mode !== 'playing' && mode !== 'countdown') return;
  beforePause = mode;
  mode = 'paused';
  resetInput();
  audio.update(sim, { mode: 'paused' });
  showPause();
}
function resume() {
  if (mode !== 'paused') return;
  closeDialog();
  mode = beforePause;
  lastFrame = performance.now();
  resetInput();
  renderRequested = true;
}
function back() {
  if (panel === 'settings' && backPanel === 'pause') {
    backPanel = '';
    showPause();
  } else if (panel === 'pause') resume();
  else if (panel === 'result') home('routes');
  else closeDialog();
}
function setScreen(screen) {
  document.body.dataset.screen = screen;
  $('#stage').hidden = screen === 'routes';
  $('#routes').hidden = screen !== 'routes';
  $('#home').hidden = screen !== 'home';
}

function home(screen = 'home') {
  loadToken++;
  closeDialog();
  resetInput();
  mode = 'menu';
  sim = null;
  if (world) {
    world.dispose();
    world = null;
    worldPromise = null;
  }
  document.body.classList.remove('riding', 'loading');
  $('#loadStatus').hidden = true;
  $('#stage').removeAttribute('aria-busy');
  $('#cover').hidden = false;
  setScreen(screen);
  worldCanvas.hidden = true;
  $('#hud').hidden = true;
  if (!routeOpen(selected)) selected = save.unlocked;
  if (screen === 'routes') routeGrid();
  window.scrollTo(0, 0);
  const focus = screen === 'routes' ? '[data-level="' + selected + '"]' : '#home [data-action=routes]';
  $(focus)?.focus({ preventScroll: true });
  audio.update(null, { mode: 'menu' });
  lastFrame = performance.now();
}
async function start(replaySeed = null) {
  if (mode === 'loading' || !routeOpen(selected)) return;
  const token = ++loadToken;
  closeDialog();
  resetInput();
  mode = 'loading';
  document.body.classList.add('loading');
  $('#stage').setAttribute('aria-busy', 'true');
  setScreen('ride');
  $('#loadStatus').hidden = false;
  if (!worldPromise)
    worldPromise = import('./world.js').then(({ createWorld }) => createWorld(worldCanvas));
  const pendingWorld = worldPromise;
  let missingPhotos = false;
  try {
    const loaded = await pendingWorld;
    if (token === loadToken) {
      missingPhotos = (await loaded.prepare(LEVELS[selected - 1], settings.quality)) === false;
      if (missingPhotos && token === loadToken) {
        loaded.dispose();
        world = null;
        throw new Error('Missing street textures');
      }
    }
    if (token !== loadToken) {
      if (mode === 'menu' && worldPromise === pendingWorld) {
        loaded.dispose();
        worldPromise = null;
      }
      return;
    }
    world = loaded;
  } catch (err) {
    if (worldPromise === pendingWorld) worldPromise = null;
    if (token !== loadToken) return;
    home('routes');
    modal(
      'error',
      'GRAPHICS',
      missingPhotos ? '無法載入街景' : '無法開啟 3D 畫面',
      missingPhotos
        ? '<p>街景圖片載入失敗，請重新開啟遊戲。</p>'
        : '<p>請開啟瀏覽器的硬體加速，或使用支援 WebGL 2 的瀏覽器重試。</p>',
      btn('back', '返回', true),
    );
    console.error(err);
    return;
  }
  document.body.classList.remove('loading');
  $('#loadStatus').hidden = true;
  $('#stage').removeAttribute('aria-busy');
  const seed =
    replaySeed ??
    (dev && params.has('seed')
      ? params.get('seed')
      : String(crypto.getRandomValues(new Uint32Array(1))[0]));
  sim = new Simulation(selected, seed, { event: dev ? params.get('event') : null });
  mode = 'countdown';
  count = 3;
  lastCount = 3;
  warningKey = '';
  hudTimer = 0;
  rafStats = [];
  document.body.classList.add('riding');
  $('#cover').hidden = true;
  worldCanvas.hidden = false;
  $('#hud').hidden = false;
  $('#hudRoute').textContent = 'STAGE ' + two(selected) + ' / ' + two(routeCount());
  $('#hudName').textContent = sim.level.name;
  $('#countdown').innerHTML = '3<small>準備出發</small>';
  $('#flash').classList.remove('hit');
  window.scrollTo(0, 0);
  world.render(
    sim,
    { menu: false, quality: settings.quality, reducedMotion: settings.reducedMotion },
    0,
  );
  updateHud();
  audio.cue('tick');
  lastFrame = performance.now();
  if (document.hidden) pause();
}
function results() {
  mode = 'result';
  resetInput();
  const secretWasHidden = save.unlocked <= MAIN_ROUTE_COUNT;
  finishRun(save, sim);
  store();
  const won = sim.status === 'won',
    last = won && selected === LEVELS.length && save.unlocked === LEVELS.length,
    revealed = won && secretWasHidden && save.unlocked > MAIN_ROUTE_COUNT,
    next = won && !last ? LEVELS[revealed ? MAIN_ROUTE_COUNT : selected] : null,
    nextRoute = next && next.id <= routeCount() && routeOpen(next.id) ? next : null,
    ticketedOut = sim.lossReason === 'tickets',
    timedOut = sim.lossReason === 'timeout',
    dist = Math.min(sim.level.distance, Math.floor(sim.player.z));
  audio.cue(won ? 'win' : 'lose');
  const title = last
    ? '六條路線，全數完騎'
    : revealed
      ? '隱藏關卡解鎖！'
      : won
        ? '平安抵達！'
        : timedOut
          ? '時間到！'
          : ticketedOut
            ? '罰單累積五張'
            : '騎乘結束';
  const stats = [
    ['行駛距離', formatM(dist)],
    ['路線完成率', Math.floor((dist / sim.level.distance) * 100) + '%'],
    ['剩餘生命', sim.player.lives + ' / 3'],
  ];
  if (sim.level.timeLimit) stats.push(['剩餘時間', clockTime(sim.remainingTime)]);
  if (timedOut) stats.push(['失敗原因', '未在時限內抵達終點']);
  else if (ticketedOut) stats.push(['逆向罰單', sim.tickets + ' 張']);
  else if (!won) stats.push(['最後碰撞', sim.lastHit || '道路障礙']);
  const paragraph = last
    ? '恭喜，你成功平安回家。'
    : revealed
      ? 'STAGE 06「交通地獄」已開放。你能在 ' + clockTime(nextRoute.timeLimit) + ' 內穿越車陣嗎？'
      : nextRoute
        ? '下一站「' + nextRoute.name + '」。'
        : ticketedOut
          ? '本次騎乘因逆向違規結束。下次在讀取條填滿前回到順向車道。'
          : sim.level.name + '的旅程暫時告一段落。';
  const badge = last
    ? '<div class="finish-badge">' +
      icon('trophy') +
      LEVELS.map((l) => '<span>' + two(l.id) + '</span>').join('') +
      '</div>'
    : '';
  dialog.dataset.nextRoute = nextRoute?.id ?? '';
  dialog.dataset.outcome = won ? 'won' : timedOut ? 'timeout' : ticketedOut ? 'tickets' : 'lost';
  modal(
    'result',
    last
      ? 'ALL STAGES CLEAR'
      : revealed
        ? 'SECRET STAGE'
        : won
          ? 'STAGE CLEAR'
          : timedOut
            ? 'TIME UP'
            : ticketedOut
              ? '違規結算'
              : 'GAME OVER',
    title,
    badge +
      '<p>' +
      paragraph +
      '</p><div class="stats">' +
      stats.map(([a, b]) => '<div><span>' + a + '</span><strong>' + b + '</strong></div>').join('') +
      '</div>',
    (nextRoute
      ? btn('next', revealed ? '挑戰交通地獄' : '前往下一關', true, 'right')
      : btn(won ? 'home' : 'retry', won ? '返回主選單' : '再騎一次', true, 'play')) +
      (won ? btn('retry', '重玩本關') : '') +
      btn('routes', '返回選關'),
    false,
    asset(
      revealed
        ? 'stage-6.webp'
        : won
          ? 'victory.webp'
          : ticketedOut
            ? 'violation.webp'
            : timedOut
              ? 'timeout.webp'
              : 'crash.webp',
    ),
  );
  if (revealed) {
    const hero = dialog.querySelector('.detail-art');
    hero.classList.add('secret-reveal');
    hero.innerHTML =
      '<span class="secret-shutter" aria-hidden="true">' +
      icon('lock') +
      '</span><span class="secret-plate" aria-hidden="true">STAGE <b>06</b>交通地獄</span>';
  }
}
function updateHud() {
  const p = sim.player,
    l = sim.level,
    d = Math.min(l.distance, Math.floor(p.z)),
    h = $('#hearts');
  if (h.dataset.lives !== String(p.lives)) {
    h.dataset.lives = p.lives;
    h.setAttribute('aria-label', '剩餘 ' + p.lives + ' 顆愛心');
    h.innerHTML = [0, 1, 2]
      .map((i) => '<span class="' + (i >= p.lives ? 'empty' : '') + '">' + icon('heart') + '</span>')
      .join('');
  }
  const total = sim.tickets + ' / ' + TICKET_LIMIT;
  if ($('#ticketCount').textContent !== total) {
    $('#ticketCount').textContent = total;
    const stack = $('#ticketStack');
    if (!sim.tickets) stack.replaceChildren();
    while (stack.childElementCount < sim.tickets) {
      const slip = document.createElement('span');
      slip.className = 'ticket-slip';
      slip.dataset.serial = String(stack.childElementCount + 1).padStart(2, '0');
      stack.append(slip);
    }
  }
  $('#wrongWayMeter').hidden = !sim.wrongWayTime && p.x >= 0;
  $('#wrongWayBar').max = TICKET_INTERVAL;
  $('#wrongWayBar').value = sim.wrongWayTime;
  const citation = sim.time - sim.lastTicketAt < 2 ? '逆向行駛，已開第 ' + sim.tickets + ' 張罰單' : '';
  if ($('#ticketAlert').textContent !== citation) $('#ticketAlert').textContent = citation;
  const timer = $('#routeTimer');
  timer.hidden = !l.timeLimit;
  if (l.timeLimit) {
    const time = clockTime(sim.remainingTime);
    if ($('#remainingTime').textContent !== time) $('#remainingTime').textContent = time;
    timer.classList.toggle('urgent', sim.remainingTime <= 30);
  }
  $('#kmh').textContent = Math.round(p.speed * 3.6);
  $('#meters').textContent = formatM(d);
  $('#remaining').textContent = '剩餘 ' + formatM(l.distance - d);
  $('#distanceBar').style.width = (100 * d) / l.distance + '%';
  const warning = sim.warning;
  if (warning && warning.id !== warningKey) audio.cue('warning');
  warningKey = warning?.id || '';
}
function advance(dt, input) {
  const hits = sim.hits,
    heals = sim.heals;
  sim.step(dt, input);
  if (sim.heals > heals) {
    audio.cue('heal');
  }
  if (sim.hits > hits) {
    audio.cue('hit');
    const flash = $('#flash');
    flash.classList.remove('hit');
    if (!settings.reducedMotion) {
      void flash.offsetWidth;
      flash.classList.add('hit');
    }
  }
  if (sim.status !== 'running') {
    updateHud();
    results();
  }
}
function frame(time) {
  const elapsed = (time - lastFrame) / 1000,
    dt = Math.min(0.1, Math.max(0, elapsed));
  lastFrame = time;
  if (mode === 'countdown') {
    count -= dt;
    const n = Math.max(0, Math.ceil(count));
    if (n !== lastCount) {
      lastCount = n;
      $('#countdown').innerHTML = n ? n + '<small>準備出發</small>' : '';
      audio.cue(n ? 'tick' : 'start');
    }
    if (count <= 0) mode = 'playing';
  }
  const driving = mode === 'playing',
    input = driving ? axes() : { steer: 0, throttle: 0 };
  if (driving) {
    advance(dt, input);
    hudTimer += dt;
    if (hudTimer >= 0.08) {
      hudTimer = 0;
      updateHud();
    }
  }
  if (sim && mode !== 'loading' && (driving || mode === 'countdown' || renderRequested)) {
    world.render(
      sim,
      { menu: false, quality: settings.quality, reducedMotion: settings.reducedMotion },
      dt,
    );
    renderRequested = false;
    if (dev && driving && elapsed > 0 && elapsed < 1) {
      rafStats.push(elapsed);
      if (rafStats.length > 240) rafStats.shift();
    }
  }
  audio.update(sim, { mode, braking: input.throttle < 0 });
  frameId = requestAnimationFrame(frame);
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen)
      await document.documentElement.requestFullscreen();
    else toast('此瀏覽器未提供全螢幕模式');
  } catch {
    toast('此瀏覽器未提供全螢幕模式');
  }
}
function action(key) {
  if (key === 'routes') home('routes');
  else if (key === 'start') start();
  else if (key === 'secretRide' && mode === 'menu' && settings.developerMode) {
    selected = LEVELS.length;
    start();
  } else if (key === 'retry') {
    if (routeOpen(selected)) start(sim?.seed);
    else home('routes');
  } else if (key === 'next') {
    const next = Number(dialog.dataset.nextRoute);
    if (mode !== 'result' || !next || next > routeCount()) return;
    selected = next;
    start();
  } else if (key === 'home') {
    if (mode === 'playing' || mode === 'countdown') pause();
    else home();
  } else if (key === 'help') showHelp();
  else if (key === 'settings') {
    if (mode === 'playing' || mode === 'countdown') pause();
    backPanel = panel;
    showSettings();
  } else if (key === 'sound') {
    settings.muted = !settings.muted;
    updateSettings();
  } else if (key === 'fullscreen') fullscreen();
  else if (key === 'pause') pause();
  else if (key === 'resume') resume();
  else if (key === 'back') back();
}
document.addEventListener('click', (event) => {
  const b = event.target.closest('button');
  if (!b || b.dataset.drive) return;
  audio.unlock();
  if (b.dataset.action !== 'sound') audio.cue('select');
  if (b.dataset.level) routeDetail(Number(b.dataset.level));
  else action(b.dataset.action);
});
document.addEventListener('input', (event) => {
  const el = event.target,
    k = el.dataset.setting;
  if (!k) return;
  settings[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
  updateSettings();
  if (k === 'developerMode') {
    const shortcut = dialog.querySelector('[data-action=secretRide]');
    if (shortcut) shortcut.hidden = !settings.developerMode;
    if (document.body.dataset.screen === 'routes') {
      if (!routeOpen(selected)) selected = save.unlocked;
      routeGrid();
    }
  }
});
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  if (panel !== 'result') back();
});
dialog.addEventListener('click', (event) => {
  if (event.target === dialog && panel !== 'result' && panel !== 'pause') back();
});
$('#routeGrid').addEventListener('keydown', (e) => {
  const focused = e.target.closest('[data-level]');
  if (!focused || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key))
    return;
  const cards = Array.from($('#routeGrid').children);
  const columns = cards.filter((card) => card.offsetTop === cards[0].offsetTop).length;
  const index = cards.indexOf(focused);
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? cards.length - 1 : index + offsets[e.key];
  e.preventDefault();
  cards[next]?.focus();
});
const controls = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !e.repeat && !dialog.open) {
    if (mode === 'playing' || mode === 'countdown') {
      e.preventDefault();
      pause();
      return;
    }
    if (mode === 'menu' && document.body.dataset.screen === 'routes') {
      e.preventDefault();
      home();
      return;
    }
  }
  if (mode !== 'playing' || dialog.open) return;
  if (controls.includes(e.code)) {
    e.preventDefault();
    pressed.add(e.code);
  }
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) {
      audio.unlock();
      audio.cue('horn');
    }
  }
});
window.addEventListener('keyup', (e) => pressed.delete(e.code));
$('#touch').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-drive]');
  if (!b || mode !== 'playing') return;
  e.preventDefault();
  audio.unlock();
  touches.set(e.pointerId, b.dataset.drive);
  b.classList.add('active');
  b.setPointerCapture(e.pointerId);
});
function release(e) {
  const k = touches.get(e.pointerId);
  touches.delete(e.pointerId);
  if (k && ![...touches.values()].includes(k))
    document.querySelector('[data-drive="' + k + '"]')?.classList.remove('active');
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  $('#touch').addEventListener(event, release);
function loseFocus() {
  resetInput();
  if (mode === 'playing' || mode === 'countdown') pause();
}
worldCanvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  loseFocus();
  toast('繪圖暫時中斷，等待恢復中');
});
worldCanvas.addEventListener('webglcontextrestored', () => {
  renderRequested = true;
  lastFrame = performance.now();
  toast('畫面已恢復');
});
window.addEventListener('blur', loseFocus);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) loseFocus();
  lastFrame = performance.now();
});
window.addEventListener('resize', () => {
  world?.resize?.(settings.quality);
  renderRequested = true;
});
window.addEventListener('pagehide', (e) => {
  loseFocus();
  if (!e.persisted) {
    cancelAnimationFrame(frameId);
    world?.dispose();
    audio.dispose();
  }
});
applyIcons();
addWear();
updateSettings();
if (dev) {
  // Test sessions have an isolated save and use the same simulation and result transitions.
  window.hellRiderDebug = {
    get screen() {
      return document.body.dataset.screen;
    },
    get sim() {
      return sim;
    },
    get mode() {
      return mode;
    },
    get metrics() {
      return {
        fps: rafStats.length ? rafStats.length / rafStats.reduce((a, b) => a + b, 0) : null,
        frames: rafStats.length,
        renderer: world?.stats ?? null,
      };
    },
    advance(seconds, steer = 0, throttle = 0) {
      const ticks = Math.floor(Math.max(0, Math.min(300, seconds)) * 60);
      for (let i = 0; i < ticks && mode === 'playing'; i++) advance(1 / 60, { steer, throttle });
      if (sim) updateHud();
      return mode;
    },
  };
}
frameId = requestAnimationFrame(frame);
