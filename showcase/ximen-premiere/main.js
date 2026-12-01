import { locations, byId, numberOf, completed, available, nextStation } from './locations.js';
import { icon } from './icons.js';
import { openArchive } from './archive.js';
import { ambience } from './ambience.js';

const $ = (id) => document.getElementById(id);
const panel = $('panel'),
  worktable = $('worktable'),
  playground = $('playground'),
  enter = $('enter');
const audio = ambience(),
  times = ['day', 'dusk', 'night'],
  timeNames = { day: '白天', dusk: '黃昏', night: '夜晚' };
document.body.classList.toggle(
  'has-touch',
  navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches
);
const archivePromise = openArchive();
let archive,
  p,
  world,
  stationModule,
  active = false,
  overview = false,
  near = null,
  district = 'exit',
  guided = null,
  cleanupStation = null,
  noticeTimer;
let focusOrigin = null;
const pins = new Map();
const art = (id) => './art/' + id + '.webp';
document.querySelectorAll('[data-icon]').forEach((el) => {
  el.innerHTML = icon(el.dataset.icon);
});
for (const l of locations) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'location-card';
  card.setAttribute('aria-label', l.full + '・' + l.job);
  card.innerHTML = `<span class="card-pic"><img src="${art(l.id)}" alt=""><span class="frame-no">${numberOf(l.id)}</span></span><span class="card-line"><b>${l.name}</b><i aria-hidden="true">↗</i></span>`;
  card.addEventListener('click', () => details(l.id));
  $('scene-list').append(card);
  const pin = document.createElement('button');
  pin.hidden = true;
  pin.type = 'button';
  pin.textContent = l.name;
  pin.setAttribute('aria-label', '步行前往' + l.full);
  pin.addEventListener('click', () => travel(l.id));
  $('pins').append(pin);
  pins.set(l.id, pin);
}
const playerPin = document.createElement('i');
playerPin.id = 'player-pin';
playerPin.title = '你的位置';
playerPin.hidden = true;
$('pins').append(playerPin);
let seed = 1963;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
for (let i = 0; i < 84; i++) {
  const s = document.createElement('i'),
    size = random() * 1.6 + 0.5;
  s.style.cssText = `left:${random() * 100}%;top:${random() * 100}%;width:${size}px;height:${size}px;opacity:${0.25 + random() * 0.6}`;
  $('sky-stars').append(s);
}
function notice(msg) {
  clearTimeout(noticeTimer);
  $('notice').textContent = msg;
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => {
    $('notice').hidden = true;
  }, 3600);
}
function syncAudio() {
  audio.play(Boolean(p && !p.muted && !document.hidden && !panel.open && !worktable.open));
}
function audioButton() {
  const b = $('audio-toggle');
  b.innerHTML = icon(p.muted ? 'mute' : 'sound', 17) + '<span>音效' + (p.muted ? '關' : '開') + '</span>';
  b.setAttribute('aria-pressed', String(!p.muted));
  b.setAttribute('aria-label', p.muted ? '開啟音效' : '關閉音效');
}
function updateLobby() {
  if (p) $('enter-label').textContent = p.ticket ? '繼續拍攝' : '領票入場';
}
function commit(patch) {
  if (!archive.write(patch)) return false;
  applyChanges(patch);
  return true;
}
function applyChanges(patch) {
  if ('title' in patch || 'colors' in patch) world?.setArtwork(p);
  updateLobby();
  if (active) drawHUD();
}
function preference(patch) {
  if (!commit(patch)) {
    Object.assign(p, patch);
    notice('設定已套用，本次無法寫入本機存檔。');
  }
}
function dialog(title, content, bind) {
  const wasOpen = panel.open;
  if (!wasOpen) focusOrigin = document.activeElement;
  $('panel-body').innerHTML =
    `<div class="panel-head"><small>${title}</small><button type="button" class="dismiss" aria-label="關閉視窗">${icon('close', 17)}</button></div><div class="panel-content">${content}</div>`;
  panel.querySelector('.dismiss').onclick = () => panel.close();
  if (!wasOpen) {
    panel.showModal();
    world?.freeze(true);
    syncAudio();
  }
  panel.scrollTop = 0;
  bind?.(panel);
}
panel.addEventListener('click', (event) => {
  if (event.target === panel) {
    const r = panel.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      panel.close();
  }
});
panel.addEventListener('close', () => {
  if (panel.open) return;
  world?.freeze(worktable.open || !active);
  syncAudio();
  if (!worktable.open && focusOrigin?.isConnected && focusOrigin.getClientRects().length)
    focusOrigin.focus({ preventScroll: true });
});
function details(id) {
  const l = byId[id],
    n = numberOf(id);
  dialog(
    'LOCATION REEL　/　' + n + ' — 06',
    `<img class="dialog-img" src="${art(id)}" alt="${l.name}場景插畫"><small class="smalltype">${l.en}</small><h2>${l.full}</h2><p><b>${l.job}</b>　${l.task}</p><p>${l.detail}</p><p class="source-line">${l.address}　<a href="${l.url}" target="_blank" rel="noopener noreferrer">地點資料 ↗</a></p>${active ? `<button class="primary" data-go>${icon('route', 16)} 步行前往</button>` : ''}`,
    (body) => {
      body.querySelector('[data-go]')?.addEventListener('click', () => {
        panel.close();
        travel(id);
      });
    }
  );
}
function help() {
  if (!p) return;
  dialog(
    'PROJECTION BOOTH　/　操作指南',
    `<h2>放映助理手冊</h2><p>先到六號出口領票，再拍下紅樓。看板、套印、收聲三站可以自由安排，最後到電影公園首映。</p><dl class="controls"><dt>移動</dt><dd>WASD、方向鍵，或手機左側搖桿</dd><dt>環顧街景</dt><dd>拖曳畫面，滾輪或雙指縮放</dd><dt>地標互動</dt><dd>靠近後按 E，或點右下角的任務</dd><dt>尋路</dt><dd>在星球全景點地標，或跟著場記走</dd></dl><button class="setting" data-reduce><b>減少鏡頭動態</b><small>${p.reduced ? '已開啟' : '已關閉'}</small></button><button class="setting" data-quality><b>省電畫質</b><small>${p.low ? '已開啟' : '自動'}</small></button><p class="source-line">本機自動存檔。街區按遊戲比例重組，角色、劇情與首映為原創。場景卡收錄各地點的資料來源。</p>${active ? '<button class="text-btn" data-lobby>返回放映社片頭</button>' : '<a class="text-btn" href="/demo">返回 Demo 目錄</a>'}`,
    (body) => {
      body.querySelector('[data-reduce]').onclick = () => {
        preference({ reduced: !p.reduced });
        world?.setReducedMotion(p.reduced);
        help();
        body.querySelector('[data-reduce]').focus();
      };
      body.querySelector('[data-quality]').onclick = () => {
        preference({ low: !p.low });
        world?.setQuality(p.low);
        help();
        body.querySelector('[data-quality]').focus();
      };
      body.querySelector('[data-lobby]')?.addEventListener('click', () => {
        panel.close();
        leave();
      });
    }
  );
}
function sheet() {
  const names = { dusk: '黃昏紅樓', misprint: '錯版海報', chimney: '煤氣廠剪影' };
  const row = (l) =>
    `<button type="button" data-location="${l.id}"><img alt="" src="${art(l.id)}"><b>${l.name}</b><small>${completed(p, l.id) ? '已收錄' : available(p, l.id) ? l.job : '尚待開拍'} ›</small></button>`;
  dialog(
    'PRODUCTION NOTES　/　場記本',
    `<h2>今晚的拍攝通告</h2><div class="explore-links">${locations.map(row).join('')}</div><p class="source-line">票背收藏　${p.discoveries.length} / 3${p.discoveries.length ? '　' + p.discoveries.map((id) => names[id]).join('・') : ''}</p>`,
    (body) => {
      body.querySelectorAll('[data-location]').forEach((b) => {
        b.onclick = () => details(b.dataset.location);
      });
    }
  );
}
function setTime(value) {
  if (!times.includes(value)) return;
  preference({ time: value });
  world?.setTime(value);
  playground.dataset.time = value;
  drawHUD();
}
function drawHUD() {
  if (!p) return;
  const goal = nextStation(p),
    l = byId[guided || goal];
  const count = locations.filter(({ id }) => completed(p, id)).length;
  $('counter').textContent = String(count).padStart(2, '0') + ' / 06';
  $('mission-status').textContent = p.finished
    ? '已首映'
    : guided
      ? '步行中'
      : overview
        ? '星球全景'
        : '拍攝中';
  $('mission-title').textContent = p.finished && !guided ? '今晚的電影已上映' : l.job;
  $('mission-note').textContent =
    p.finished && !guided
      ? '回公園重播，或在街區找出三種票背。'
      : guided
        ? '跟著場記前往' + l.full + '。操作方向鍵或搖桿可自由走動。'
        : l.task;
  $('guide-label').textContent = guided
    ? '停止帶路'
    : near === goal && !overview
      ? byId[goal].action
      : '跟著場記去' + byId[goal].name;
  $('map-label').textContent = overview ? '回到街上' : '星球全景';
  $('map-toggle').setAttribute('aria-label', $('map-label').textContent);
  $('sheet-toggle').setAttribute('aria-label', '場記本');
  $('time-toggle').innerHTML =
    icon(p.time === 'day' ? 'sun' : p.time, 16) + '<span>' + timeNames[p.time] + '</span>';
  $('time-toggle').setAttribute('aria-label', '切換時段，目前' + timeNames[p.time]);
  $('where').textContent = overview ? '西門町小行星' : byId[district].full;
  $('where-en').textContent = overview ? 'XIMEN PLANET' : byId[district].en;
  $('interact').hidden = Boolean(!near || overview || guided);
  if (near) $('interact').innerHTML = icon('focus', 17) + byId[near].action;
}
function setOverview(value) {
  guided = null;
  overview = value;
  playground.classList.toggle('overview', value);
  world?.overview(value);
  if (!value) for (const n of [...pins.values(), playerPin]) n.hidden = true;
  if (value) $('walk-marker').hidden = true;
  drawHUD();
}
function clearGuidance() {
  if (!guided) return;
  guided = null;
  world?.stopGuide?.();
  drawHUD();
}
function travel(id) {
  if (!world || !byId[id]) return;
  setOverview(false);
  if (near === id) {
    interact(id);
    return;
  }
  guided = id;
  drawHUD();
  if (!world.goTo(id)) {
    guided = null;
    drawHUD();
  }
}
function placePin(n, point) {
  n.hidden = !point.visible;
  if (point.visible) {
    n.style.left = point.x + 'px';
    n.style.top = point.y + 'px';
  }
}
function callbacks() {
  return {
    canvas: $('world'),
    onNear(id) {
      near = id;
      if (active) drawHUD();
    },
    onMove(id) {
      district = id;
      audio.region(id);
      if (active) drawHUD();
    },
    onArrive(id) {
      const selected = guided === id;
      guided = null;
      near = id;
      district = id;
      if (p.site !== id) commit({ site: id });
      drawHUD();
      if (selected && !panel.open && !worktable.open) interact(id);
    },
    onMarker(point) {
      const n = $('walk-marker');
      n.hidden = overview || !point.visible;
      if (!n.hidden) {
        n.style.left = point.x + 'px';
        n.style.top = point.y + 'px';
        n.lastElementChild.textContent = byId[point.id]?.name || '';
      }
    },
    onPins(points) {
      for (const pt of points) {
        const n = pins.get(pt.id);
        if (n) placePin(n, pt);
      }
    },
    onPlayerPin(pt) {
      placePin(playerPin, pt);
    },
    onRouteError() {
      guided = null;
      drawHUD();
      notice('這段路暫時沒有通道。請先走到街口，再請場記帶路。');
    },
    onContextLost() {
      notice('畫面暫停，正在恢復 3D 街景。');
    },
    onContextRestored() {
      notice('街景已恢復。');
    },
  };
}
async function begin() {
  if (!p || enter.disabled) return;
  enter.disabled = true;
  $('enter-label').textContent = '開映中…';
  try {
    const modules = await Promise.all([import('./world.js'), import('./stations.js')]);
    stationModule = modules[1];
    $('lobby').hidden = true;
    playground.hidden = false;
    document.body.classList.add('playing');
    window.scrollTo(0, 0);
    active = true;
    if (!world) world = modules[0].createWorld(callbacks());
    $('fallback').hidden = true;
    world.freeze(false);
    world.setReducedMotion(p.reduced);
    world.setQuality(p.low);
    world.setTime(p.time);
    world.setArtwork(p);
    playground.dataset.time = p.time;
    near = p.site;
    district = p.site;
    world.restore(p.site);
    setOverview(false);
    syncAudio();
    $('guide').focus({ preventScroll: true });
  } catch (error) {
    active = true;
    $('lobby').hidden = true;
    playground.hidden = false;
    document.body.classList.add('playing');
    $('fallback').hidden = false;
    if (!String(error?.message).match(/webgl|context/i))
      $('fallback').querySelector('p').textContent = '街景暫時無法載入。可以先翻閱場景卡，稍後再由片頭入場。';
    $('return-lobby').focus();
  } finally {
    enter.disabled = false;
    updateLobby();
  }
}
function leave() {
  active = false;
  guided = null;
  near = null;
  world?.freeze(true);
  $('lobby').hidden = false;
  playground.hidden = true;
  document.body.classList.remove('playing');
  updateLobby();
  enter.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function closeWork() {
  cleanupStation?.();
  cleanupStation = null;
  if (worktable.open) worktable.close();
}
worktable.addEventListener('close', () => {
  if (worktable.open) return;
  cleanupStation?.();
  cleanupStation = null;
  world?.freeze(panel.open || !active);
  syncAudio();
  drawHUD();
  if (active) $('guide').focus({ preventScroll: true });
});
function interact(id) {
  if (!active || !world || !stationModule || worktable.open || panel.open || !id || near !== id || overview)
    return;
  guided = null;
  world.frameShot(id);
  world.freeze(true);
  if (p.site !== id) commit({ site: id });
  worktable.showModal();
  syncAudio();
  cleanupStation = stationModule.openStation({
    id,
    host: $('station-host'),
    progress: p,
    capture: (key) => world.capture(key),
    commit,
    close: closeWork,
    commitPhoto: async (patch) => {
      const ok = await archive.writePhoto(patch);
      if (ok) applyChanges(patch);
      return ok;
    },
    setTime,
    getTime: () => p.time,
    isMuted: () => p.muted,
    setMuted: (muted) => {
      preference({ muted });
      audioButton();
      syncAudio();
    },
    setScreenCanvas: (canvas) => world.setScreenCanvas(canvas),
  });
}
$('audio-toggle').onclick = () => {
  if (p) {
    preference({ muted: !p.muted });
    audioButton();
    syncAudio();
  }
};
$('help').onclick = help;
enter.onclick = begin;
$('sheet-toggle').onclick = sheet;
$('return-lobby').onclick = leave;
$('map-toggle').onclick = () => setOverview(!overview);
$('time-toggle').onclick = () => setTime(times[(times.indexOf(p.time) + 1) % times.length]);
$('interact').onclick = () => interact(near);
$('guide').onclick = () => {
  if (guided) clearGuidance();
  else travel(nextStation(p));
};
window.addEventListener('keydown', (e) => {
  if (!active || worktable.open || panel.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    clearGuidance();
  if (e.repeat) return;
  if (e.code === 'KeyE') interact(near);
  if (e.code === 'KeyM') setOverview(!overview);
});
let pointer = null;
const stick = $('joystick'),
  knob = stick.firstElementChild;
function steer(e) {
  if (pointer !== e.pointerId) return;
  const rect = stick.getBoundingClientRect(),
    radius = rect.width * 0.35;
  let x = (e.clientX - rect.left - rect.width / 2) / radius,
    y = (e.clientY - rect.top - rect.height / 2) / radius;
  const scale = Math.max(1, Math.hypot(x, y));
  x /= scale;
  y /= scale;
  knob.style.transform = `translate(${x * radius * 0.65}px,${y * radius * 0.65}px)`;
  world?.setInput(x, -y);
}
function rest() {
  pointer = null;
  knob.style.transform = '';
  world?.setInput(0, 0);
}
stick.onpointerdown = (e) => {
  if (pointer !== null) return;
  clearGuidance();
  pointer = e.pointerId;
  stick.setPointerCapture(pointer);
  steer(e);
};
stick.onpointermove = steer;
stick.onpointerup =
  stick.onpointercancel =
  stick.onlostpointercapture =
    (e) => {
      if (e.pointerId === pointer) rest();
    };
window.addEventListener('blur', rest);
document.addEventListener('visibilitychange', syncAudio);
archivePromise.then((value) => {
  archive = value;
  p = archive.state;
  audioButton();
  updateLobby();
  if (archive.issue) notice(archive.issue);
});
