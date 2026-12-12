import './ui.css';
import './editions.css';
import { paintMap } from './ui-map.js';
import { landmarks } from './world.js';

const icons = {
  classic: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',
  real: '<circle cx="12" cy="12" r="9.5"/><path d="m7.1 3.9 5 8.6m-1.2-4.3h9.6m-4.1 0-4.8 8.3m4.7 3.7-4.8-8.4m1.2 4.1H3m4.2 0 4.8-8.1"/>',
  health: '<path fill="currentColor" stroke="none" d="M12 21.4 3.2 13C-4 5.5 6.2-1.5 12 5.2 17.8-1.5 28 5.5 20.8 13Z"/>',
  survey: '<path d="m2 15 10-5 10 5-10 5-10-5Zm5.5-3.3V7.8L11 6v4.7m2 0V3.7l3.8-1.8v10.4"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  help: '<path d="M9 5H4v14h6l2 2 2-2h6V5h-5l-3 2-3-2Zm3 2v13"/>',
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  enter: '<path d="M20 5v9H4m5-5-5 5 5 5"/>',
  pin: '<path d="M19 10c0 4.5-7 11-7 11S5 14.5 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15"/>',
  box: '<path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7m-9 4v10m-4.5-16 9 4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 6v6l4 2"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  gas: '<path d="m5 15 7-7 7 7"/>',
  brake: '<path d="m5 9 7 7 7-7"/>',
  gear: '<path d="m9 4 1-2h4l1 2 3 2 2 .1 1.8 3.4-1.1 2.5v2l1 2-2 3.1-2.2.1-2.8 1.7-1 2h-3.5l-1-2-3-1.7-2.3-.1-1.6-3.2 1.1-2v-2l-1.1-2.3L4 6.3h2.1Z" transform="translate(1 1) scale(.9)"/><circle cx="12" cy="12" r="3"/>',
  heart:
    '<path d="M1 4h3V2h5v2h2v2h2V4h2V2h5v2h3v7h-2v3h-3v3h-3v3h-2v2h-2v-2H9v-3H6v-3H3v-3H1z" fill="currentColor" stroke="none"/>',
  warning: '<path d="m12 3 10 18H2zM12 8v6m0 2v1"/>',
};
function icon(name) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">' +
    icons[name] +
    '</svg>'
  );
}
function wordmark(word) {
  return (
    '<span class="hr-word" aria-hidden="true">' +
    [...word].map((letter) => '<i class="hr-glyph glyph-' + letter + '"></i>').join('') +
    '</span>'
  );
}
const money = (value) => 'NT$ ' + Math.round(value || 0).toLocaleString('zh-TW');
const dist = (value) => (value >= 1000 ? (value / 1000).toFixed(1) + ' km' : Math.round(value || 0) + ' m');
const timer = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds || 0));
  return (
    Math.floor(s / 60)
      .toString()
      .padStart(2, '0') +
    ':' +
    String(s % 60).padStart(2, '0')
  );
};
const marketPhases = {
  clear: '通行中',
  arriving: '車輛靠邊中',
  unloading: '貨車卸貨',
  curbStop: '車輛臨停',
  crossing: '行人穿越',
  clearing: '車流紓解中',
};
function marketStatus(market) {
  const phase =
    market.serviceLabel && ['unloading', 'curbStop'].includes(market.phase)
      ? market.serviceLabel
      : (marketPhases[market.phase] ?? '通行中');
  const wait = Math.ceil(market.delaySeconds || 0);
  return phase + (market.blocked && wait > 0 ? ' · 約等 ' + wait + ' 秒' : '');
}
function cargoTerms(order, state) {
  const { cargo } = order;
  const riding = order.stage === 'drop';
  if (cargo.type === 'group') return cargo.label + ' · 含團訂加給 $' + cargo.premium;
  if (cargo.type === 'soup')
    return (
      cargo.label +
      ' · ' +
      (riding ? '完整 ' + Math.floor(order.integrity) + '%' : '保留 80%') +
      (order.integrity >= 80 ? ' 加 $' + cargo.bonus : ' · 已灑出')
    );
  if (cargo.type === 'fresh') {
    const seconds = riding ? cargo.freshSeconds - (order.limit - state.timeLeft) : cargo.freshSeconds;
    return (
      cargo.label + ' · ' + (seconds >= 0 ? timer(seconds) + ' 內送達加 $' + cargo.bonus : '鮮度加給已到期')
    );
  }
  return '';
}
function directionText(state) {
  if (state.near) return '靠邊停車，按 E 交接';
  if (state.maneuver) return state.maneuver;
  if (!state.route?.length) return '';
  const player = state.player;
  const point = state.route.find((p) => Math.hypot(p.x - player.x, p.z - player.z) > 13);
  if (!point) return '目的地就在附近';
  let delta = Math.atan2(point.x - player.x, player.z - point.z) - player.heading;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  if (Math.abs(delta) > 2.35) return '迴轉接回路線';
  if (delta > 0.52) return '往右接回路線';
  if (delta < -0.52) return '往左接回路線';
  return '沿導航路線前進';
}

export function createUI(root, actions) {
  const ui = document.createElement('div');
  ui.className = 'hr-ui';
  root.append(ui);
  ui.innerHTML = `
    <section data-id="title" class="hr-screen hr-cover">
      <header class="hr-head">
        <div class="hr-brand" aria-label="地獄騎士系列">
          <span class="hr-emblem" aria-hidden="true"><i></i><i></i><i></i></span>
          <span><strong>地獄騎士</strong><small>HELL RIDER SERIES</small></span>
        </div>
        <div class="hr-tools">
          <button class="hr-ico" data-action="sound" aria-label="關閉音效" title="切換音效">${icon('sound')}</button>
          <button class="hr-ico" data-action="settings" aria-label="開啟遊戲設定" title="遊戲設定">${icon('gear')}</button>
          <button class="hr-ico hr-fullscreen" data-action="full" aria-label="切換全螢幕" title="切換全螢幕">${icon('expand')}</button>
        </div>
      </header>
      <main class="hr-hero">
        <h1 data-id="logo" aria-label="Hell Rider Taipei II">${wordmark('HELL')}${wordmark('RIDER')}<span class="hr-ii" aria-hidden="true"></span><span class="hr-cityword" aria-hidden="true">TAIPEI <i></i><i></i><i></i></span></h1>
        <p class="hr-tagline">穿過台北車陣，準時送達。</p>
        <div class="hr-editions" role="group" aria-label="選擇遊戲版本">
          <button data-action="edition" data-edition="1">${icon('classic')}<b>一代</b><span>經典方塊</span></button>
          <button data-action="edition" data-edition="2">${icon('real')}<b>二代</b><span>寫實街景</span></button>
        </div>
        <div class="hr-entry">
          <button class="hr-start" data-action="start"><b>開始值班</b><span class="hr-cta-arrow">${icon('arrow')}</span></button>
          <button class="hr-guide" data-action="help">${icon('help')}<span>操作指南</span></button>
        </div>
      </main>
      <footer class="hr-footer"><div>${icon('pin')}<b>台北市 · 信義區</b></div>
        <div class="hr-best"><i></i>最佳分數 <b data-id="titleBest">000000</b></div></footer>
    </section>
    <section data-id="ride" class="hr-screen hr-ride" hidden aria-label="騎乘儀表">
      <div class="hr-order hr-panel" data-id="orderCard">
        <div class="hr-order-top"><span>${icon('box')} <b data-id="stage">外送派單</b></span><strong data-id="pay"></strong></div>
        <div class="hr-stops"><div><b>A</b><span data-id="rest"></span></div><div><b>B</b><span data-id="cust"></span></div></div>
        <div data-id="cargo" class="hr-cargo" hidden></div>
        <div class="hr-order-data"><span data-id="ordDistance"></span><span>${icon('clock')} <small data-id="ordClockLabel"></small><strong data-id="ordTime"></strong></span></div>
        <div class="hr-order-actions"><button data-action="interact" data-id="interact"><kbd>E</kbd><span data-id="interactText">接受訂單</span></button><button data-action="skip" data-id="skip"><kbd>X</kbd>略過</button></div>
        <div class="hr-routehint" data-id="routeHint" hidden></div>
        <div class="hr-market-hint" data-id="marketHint" hidden><span data-id="trafficNote"></span><button data-action="marketToggle" data-id="marketToggle"><kbd>R</kbd> <span data-id="toggleText"></span></button></div>
      </div>
      <button class="hr-offline hr-panel" data-id="offline" data-action="availability" hidden>自由騎乘　<kbd>F</kbd> 上線接單</button>
      <div class="hr-topright"><div class="hr-hearts" data-id="hearts" role="img" aria-label="三點生命">${icon('heart').repeat(3)}</div><button class="hr-ico" data-action="pause" title="暫停（Esc）" aria-label="暫停">${icon('pause')}</button></div>
      <div class="hr-info"><div class="hr-proof" role="status" data-id="deliveryProof" hidden><span>✓　餐點已送達</span><b data-id="proofAmount"></b><small data-id="proofTip"></small></div><div class="hr-warning" data-id="warning" role="status" hidden></div><div class="hr-notice" data-id="notice" role="status" hidden></div></div>
      <button class="hr-minimap hr-panel" data-action="map" aria-label="開啟街區地圖"><div class="hr-mapbox"><canvas data-id="mini"></canvas><span class="hr-north">N ▴</span><span class="hr-mini-key"><kbd>M</kbd>${icon('expand')}</span></div><span class="hr-street">${icon('pin')}<b data-id="street"></b></span></button>
      <div class="hr-dash"><div class="hr-speed"><b data-id="speed">0</b><span>KM/H</span></div><div class="hr-tach"><i data-id="tach"></i></div><div class="hr-earn"><span>收入 <b data-id="income"></b></span><span>完成 <b data-id="done"></b></span></div></div>
      <div class="hr-touch"><div><button data-drive="left" aria-label="左轉">${icon('left')}</button><button data-drive="right" aria-label="右轉">${icon('right')}</button></div><div><button data-drive="brake" aria-label="煞車或倒車">${icon('brake')}</button><button data-drive="gas" aria-label="加速">${icon('gas')}</button></div></div>
    </section>
    <div class="hr-hit" data-id="flash" aria-hidden="true"></div>
    <section data-id="pause" class="hr-screen hr-shade" hidden>
      <div class="hr-dialog" role="dialog" aria-modal="true" aria-labelledby="hr-pause-title">
        <small class="hr-eyebrow">SHIFT PAUSED</small><h2 id="hr-pause-title">值班暫停</h2>
        <div class="hr-dialoglist"><button class="hr-primary" data-action="resume">繼續騎乘 ${icon('arrow')}</button>
        <button data-action="survey">街區鳥瞰 ${icon('survey')}</button><button data-action="help">操作指南 ${icon('help')}</button><button data-action="settings">遊戲設定 ${icon('gear')}</button><button data-id="availMenu" data-action="availability">下線自由騎乘</button><button data-action="finish">收班結算</button></div>
      </div>
    </section>
    <section data-id="over" class="hr-screen hr-shade" hidden>
      <div class="hr-dialog hr-receipt" role="dialog" aria-modal="true" aria-labelledby="hr-over-title">
        <small class="hr-eyebrow">SHIFT RECEIPT</small><h2 id="hr-over-title">值班結算</h2><p data-id="sumReason"></p>
        <div class="hr-total"><span>本班收入</span><strong data-id="sumIncome"></strong></div>
        <dl class="hr-results"><div><dt>完成訂單</dt><dd data-id="sumDone"></dd></div><div><dt>逾時訂單</dt><dd data-id="sumLate"></dd></div><div><dt>平均評價</dt><dd data-id="sumRating"></dd></div><div><dt>騎乘里程</dt><dd data-id="sumMeters"></dd></div><div><dt>本班分數</dt><dd data-id="sumScore"></dd></div><div><dt>最佳分數</dt><dd data-id="sumBest"></dd></div></dl>
        <div class="hr-dialoglist"><button class="hr-primary" data-action="restart">再跑一班 ${icon('arrow')}</button><button data-action="menu">返回標題</button></div>
      </div>
    </section>
    <section data-id="atlas" class="hr-screen hr-shade" hidden>
      <div class="hr-dialog hr-atlas" role="dialog" aria-modal="true" aria-labelledby="hr-map-title"><div class="hr-modalhead"><div><small class="hr-eyebrow">XINYI DISTRICT</small><h2 id="hr-map-title">街區地圖</h2></div><button data-action="map" class="hr-ico" aria-label="關閉地圖">${icon('close')}</button></div>
        <div class="hr-mapframe"><canvas data-id="big"></canvas><span class="hr-north">N ▴</span></div>
        <div class="hr-maplegend"><span><i class="hr-loc"></i>目前位置</span><span><i class="hr-way"></i>導航</span><span><b>A</b>取餐</span><span><b>B</b>送達</span><span><i class="hr-jamdot"></i>市場回堵</span><span data-id="altLegend" hidden><i class="hr-altway"></i>可選路線</span></div>
        <div class="hr-route-choice" data-id="choices" hidden><strong data-id="choiceMarket"></strong><div><button data-action="mainRoad" data-id="mainRoad"></button><button data-action="sideRoad" data-id="sideRoad"></button></div></div>
        <div class="hr-atlas-foot"><p data-id="atlasDest"></p><button data-action="survey">${icon('survey')} 街區鳥瞰 <kbd>C</kbd></button></div></div>
    </section>
    <section data-id="survey" class="hr-screen hr-survey" aria-label="街區鳥瞰" hidden>
      <div class="hr-survey-head"><div class="hr-view-title"><small>${icon('survey')} 街區鳥瞰</small><h2 data-id="viewTitle">信義全景</h2></div>
        <button class="hr-view-back" data-action="survey">${icon('left')}<span data-id="viewBack">回到騎乘</span></button></div>
      <nav class="hr-shotmenu" aria-label="選擇鳥瞰地標"><div class="hr-shothelp"><span>地標取景</span><small class="hr-orbit-mouse">拖曳環繞 · 滾輪縮放</small><small class="hr-orbit-touch">拖曳環繞 · 雙指縮放</small></div>
        <div class="hr-shots"></div></nav>
    </section>
    <section data-id="sheet" class="hr-screen hr-shade hr-sheet" hidden>
      <div class="hr-dialog" role="dialog" aria-modal="true" aria-labelledby="hr-sheet-title"><div class="hr-modalhead"><div><small class="hr-eyebrow" data-id="sheetEyebrow"></small><h2 id="hr-sheet-title" data-id="sheetTitle"></h2></div><button data-action="closeSheet" class="hr-ico" aria-label="關閉">${icon('close')}</button></div>
      <div data-id="helpBody"><dl class="hr-bindings"><div><dt>加速 / 煞車、倒車</dt><dd><kbd>W</kbd><kbd>S</kbd> / <kbd>↑</kbd><kbd>↓</kbd></dd></div><div><dt>左轉 / 右轉</dt><dd><kbd>A</kbd><kbd>D</kbd> / <kbd>←</kbd><kbd>→</kbd></dd></div><div><dt>接單 / 取餐 / 送達</dt><dd><kbd>E</kbd> / <kbd>Enter</kbd></dd></div><div><dt>略過派單 / 街區地圖</dt><dd><kbd>X</kbd> / <kbd>M</kbd></dd></div><div><dt>市場大路 / 繞巷</dt><dd><kbd>R</kbd></dd></div><div><dt>街區鳥瞰</dt><dd><kbd>C</kbd></dd></div><div><dt>喇叭 / 暫停</dt><dd><kbd>Space</kbd> / <kbd>Esc</kbd></dd></div></dl><p class="hr-helpnote">接單後跟著地圖橘線到 A 點取餐，再送往 B 點。永吉團訂按份數加價，永春冰品與麵線趁鮮送到有加給，吳興湯品在急彎與碰撞時會灑出。市場口可以等車流散開，也能按 R 改走後巷。抵達時停妥機車，按交接鍵。待接單時按 F 可下線自由騎乘，也可從暫停選單切換。</p><details class="hr-padguide"><summary>觸控與遊戲手把</summary><p>觸控時，左下方控制方向，右下方控制油門與煞車。標準手把使用左類比搖桿轉向，RT 加速、LT 煞車、A 交接、X 略過、B 鳴喇叭、LB 切換市場路線、View 開地圖、Menu 暫停。</p></details></div>
      <div data-id="settingsBody" class="hr-options"><button data-action="sound"><span>遊戲音效</span><strong data-id="optSound"></strong></button><button data-action="shake"><span>碰撞鏡頭震動</span><strong data-id="optShake"></strong></button><button data-action="quality"><span>畫面品質</span><strong data-id="optQuality"></strong></button></div>
      <div class="hr-dialoglist"><button data-action="closeSheet" class="hr-primary">返回 ${icon('enter')}</button></div></div>
    </section>`;
  const el = Object.fromEntries(
    Array.from(ui.querySelectorAll('[data-id]'), (element) => [element.dataset.id, element]),
  );
  const touch = { gas: false, brake: false, left: false, right: false };
  const text = (node, value) => {
    const next = String(value ?? '');
    if (el[node].textContent !== next) el[node].textContent = next;
  };
  const show = (node, visible) => {
    if (el[node].hidden === Boolean(visible)) el[node].hidden = !visible;
  };
  let last,
    previousMode,
    sheet = '',
    focusReturn,
    lastMapTime = -Infinity,
    previousMapOpen = false;
  let lastAtlasRoute, lastAtlasWidth, lastAtlasHeight;
  let lastSound,
    lastHearts,
    lastFlash,
    lastTach,
    previousSurvey = false;
  const shotList = ui.querySelector('.hr-shots');
  for (const place of [{ id: 'district', name: '信義全景' }, ...landmarks]) {
    const button = document.createElement('button');
    button.dataset.action = 'focusLandmark';
    button.dataset.landmark = place.id;
    button.setAttribute('aria-pressed', String(place.id === 'district'));
    button.textContent = place.name;
    shotList.append(button);
  }
  const landmarkButtons = [...ui.querySelectorAll('[data-landmark]')];
  function selectedLandmark(id) {
    for (const button of landmarkButtons) {
      const selected = button.dataset.landmark === id;
      button.setAttribute('aria-pressed', String(selected));
      if (selected) text('viewTitle', button.textContent);
    }
  }
  function blockBehindDialog(block) {
    for (const area of [el.title, el.ride, el.pause, el.over]) {
      if (area.inert !== block) area.inert = block;
    }
  }
  const soundButton = ui.querySelector('.hr-head [data-action="sound"]');
  if (!document.fullscreenEnabled) ui.querySelector('.hr-fullscreen').hidden = true;
  function openSheet(name) {
    focusReturn = document.activeElement;
    sheet = name;
    blockBehindDialog(true);
    text('sheetTitle', name === 'help' ? '操作指南' : '遊戲設定');
    text('sheetEyebrow', name === 'help' ? 'RIDER MANUAL' : 'RIDER SETTINGS');
    show('sheet', true);
    show('helpBody', name === 'help');
    show('settingsBody', name === 'settings');
    el.sheet.querySelector('button').focus({ preventScroll: true });
  }
  function closeSheet() {
    sheet = '';
    show('sheet', false);
    blockBehindDialog(false);
    if (focusReturn?.isConnected && focusReturn.offsetWidth) focusReturn.focus({ preventScroll: true });
  }
  const editions = [...ui.querySelectorAll('.hr-editions button')];
  function setEdition(edition) {
    for (const button of editions) {
      button.setAttribute('aria-pressed', String(+button.dataset.edition === edition));
    }
    el.logo.setAttribute('aria-label', edition === 2 ? 'Hell Rider Taipei II' : 'Hell Rider Taipei');
    el.hearts.innerHTML = icon(edition === 2 ? 'health' : 'heart').repeat(3);
    lastHearts = null;
  }
  const handlers = {
    edition: (button) => actions.selectEdition(Number(button.dataset.edition)),
    start: () => actions.start(),
    restart: () => actions.restart(),
    interact: () => actions.interact(),
    skip: () => actions.skip(),
    pause: () => actions.pause(),
    resume: () => actions.resume(),
    finish: () => actions.finish(),
    availability: () => {
      if (last.mode === 'paused') actions.resume();
      actions.availability();
    },
    menu: () => actions.menu(),
    map: () => actions.toggleMap(),
    marketToggle: () => actions.marketRoute(),
    mainRoad: () => actions.marketRoute('wait'),
    sideRoad: () => actions.marketRoute('detour'),
    survey: () => actions.survey(),
    focusLandmark: (button) => {
      const id = button.dataset.landmark;
      selectedLandmark(id);
      actions.focusLandmark(id);
    },
    help: () => openSheet('help'),
    settings: () => openSheet('settings'),
    closeSheet,
    sound: () => actions.settings({ sound: !last.settings.sound }),
    shake: () => actions.settings({ shake: !last.settings.shake }),
    quality: () => actions.settings({ quality: last.settings.quality === 'high' ? 'low' : 'high' }),
    full: async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        /* Some embedded browser views disallow fullscreen. */
      }
    },
  };
  ui.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button || !last) return;
    handlers[button.dataset.action]?.(button);
    render(last);
    if (['interact', 'skip', 'start', 'restart', 'resume', 'edition'].includes(button.dataset.action)) button.blur();
  });
  ui.querySelectorAll('[data-drive]').forEach((button) => {
    const key = button.dataset.drive;
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      touch[key] = true;
      button.classList.add('is-held');
    });
    const release = () => {
      touch[key] = false;
      button.classList.remove('is-held');
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
  });
  function clearTouch() {
    Object.keys(touch).forEach((key) => (touch[key] = false));
    ui.querySelectorAll('.is-held').forEach((button) => button.classList.remove('is-held'));
  }
  window.addEventListener('blur', clearTouch);
  window.addEventListener(
    'keydown',
    (event) => {
      if (!sheet) return;
      event.stopImmediatePropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSheet();
        return;
      }
      if (event.key === 'Tab') {
        const buttons = [...el.sheet.querySelectorAll('button, summary')].filter((b) => b.offsetWidth);
        const first = buttons[0],
          final = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          final.focus();
        } else if (!event.shiftKey && document.activeElement === final) {
          event.preventDefault();
          first.focus();
        }
      }
    },
    true,
  );

  function render(state) {
    last = state;
    const mode = state.mode,
      surveying = Boolean(state.survey);
    if (previousMode !== mode || previousSurvey !== surveying) {
      if (surveying && !previousSurvey) selectedLandmark('district');
      previousSurvey = surveying;
      if (sheet) closeSheet();
      clearTouch();
      for (const [node, expected] of [
        ['title', 'title'],
        ['ride', 'ride'],
        ['pause', 'paused'],
        ['over', 'over'],
      ])
        show(node, mode === expected && !surveying);
      previousMode = mode;
    }
    const flash =
      mode === 'ride' && !surveying && !state.mapOpen
        ? Math.min(1, Math.max(0, state.hit || 0)).toFixed(2)
        : '0';
    if (flash !== lastFlash) {
      el.flash.style.opacity = flash;
      lastFlash = flash;
    }
    show('survey', surveying);
    const expanded = Boolean(!surveying && state.mapOpen && (mode === 'ride' || mode === 'paused'));
    show('atlas', expanded);
    blockBehindDialog(Boolean(sheet || expanded || surveying));
    if (surveying) {
      text('viewBack', state.mapOpen ? '回到地圖' : mode === 'paused' ? '回到暫停選單' : '回到騎乘');
      previousMapOpen = false;
      return;
    }
    if (expanded && !previousMapOpen) el.atlas.querySelector('button').focus({ preventScroll: true });
    const settings = state.settings;
    if (lastSound !== settings.sound) {
      soundButton.innerHTML = icon(settings.sound ? 'sound' : 'mute');
      soundButton.setAttribute('aria-label', settings.sound ? '關閉音效' : '開啟音效');
      soundButton.setAttribute('aria-pressed', String(settings.sound));
      lastSound = settings.sound;
    }
    if (sheet === 'settings' || mode === 'paused') {
      text('optSound', settings.sound ? '開啟' : '關閉');
      text('optShake', settings.shake ? '開啟' : '關閉');
      text('optQuality', settings.quality === 'high' ? '高畫質' : '效能優先');
    }
    if (mode === 'title')
      text(
        'titleBest',
        Math.round(state.best || 0)
          .toString()
          .padStart(6, '0'),
      );
    if (mode === 'paused') {
      show('availMenu', state.order?.stage === 'offer');
      text('availMenu', state.offline ? '上線接單' : '下線自由騎乘');
    }
    if (mode === 'over') {
      text(
        'sumReason',
        state.endedSafely ? '平安收班，這是你本班的外送紀錄。' : '三點生命已用盡，本班外送紀錄如下。',
      );
      text('sumIncome', money(state.income));
      text('sumDone', state.completed + ' 單');
      text('sumLate', (state.failed || 0) + ' 單');
      text('sumRating', state.completed ? '★ ' + Number(state.rating || 0).toFixed(1) : '—');
      text('sumMeters', dist(state.meters));
      text('sumScore', state.score);
      text('sumBest', state.best);
    }
    if (mode !== 'ride' && !expanded) {
      previousMapOpen = false;
      return;
    }
    const order = state.offline ? null : state.order;
    show('offline', Boolean(state.offline));
    show('orderCard', Boolean(order));
    if (order) {
      const offer = order.stage === 'offer';
      const picking = order.stage === 'pickup';
      if (el.orderCard.dataset.stage !== order.stage) el.orderCard.dataset.stage = order.stage;
      text(
        'stage',
        (order.longHaul ? '跨區長單' : order.express ? '急件' : offer ? '新訂單' : '') +
          (offer ? '' : (order.longHaul || order.express ? ' · ' : '') + (picking ? '取餐' : '送達')),
      );
      text('pay', money(order.basePay));
      text('rest', (order.longHaul ? order.origin + '｜' : '') + order.restaurant.name);
      text('cust', (order.longHaul ? order.destination + '｜' : '') + order.customer.name);
      const cargo = cargoTerms(order, state);
      text('cargo', cargo);
      show('cargo', Boolean(cargo));
      text('ordDistance', '預估 ' + dist(order.distance));
      text('ordClockLabel', (order.express ? '急件' : '') + (order.stage === 'drop' ? '剩餘' : '取餐後起計'));
      text('ordTime', timer(order.stage === 'drop' ? state.timeLeft : order.limit));
      el.ordTime.classList.toggle('is-late', order.stage === 'drop' && state.timeLeft <= 20);
      show('skip', offer);
      show('interact', offer || state.near);
      text('interactText', offer ? '接受訂單' : picking ? '確認取餐' : '交付餐點');
      show('routeHint', !offer && !state.near);
      if (!offer) text('routeHint', directionText(state));
      text(
        'atlasDest',
        (offer ? '派單　' : '導航　') +
          order.restaurant.name +
          ' → ' +
          order.customer.name +
          (order.recipient ? ' · 交給' + order.recipient : ''),
      );
    } else text('atlasDest', '自由騎乘中');
    const market = order && order.stage !== 'offer' ? (state.market ?? state.localMarket) : null;
    const choices = market && state.marketOptions?.detour;
    const detour = state.guidance === 'detour';
    show('marketHint', Boolean(market && (choices || market.blocked)));
    show('marketToggle', Boolean(choices));
    show('choices', Boolean(choices));
    show('altLegend', Boolean(choices));
    if (market) {
      const status = market.name + ' · ' + marketStatus(market);
      text('trafficNote', status);
      if (choices) {
        text('toggleText', detour ? '走大路' : '改走' + choices.alleyName);
        const activity = [
          market.rhythm,
          market.queueCount ? market.queueCount + ' 輛等候' : '',
          market.crossers ? market.crossers + ' 人過街' : '',
        ].filter(Boolean);
        text('choiceMarket', status + (activity.length ? '（' + activity.join('、') + '）' : ''));
        text('mainRoad', '走大路 · ' + dist(state.marketOptions.wait.distance));
        text('sideRoad', choices.alleyName + ' · ' + dist(choices.distance));
        el.mainRoad.setAttribute('aria-pressed', String(state.guidance === 'wait'));
        el.sideRoad.setAttribute('aria-pressed', String(detour));
      }
    }
    if (lastHearts !== state.hearts) {
      [...el.hearts.children].forEach((heart, i) => heart.classList.toggle('is-empty', i >= state.hearts));
      el.hearts.setAttribute('aria-label', '剩餘 ' + state.hearts + ' 點生命');
      lastHearts = state.hearts;
    }
    text('street', state.street || '信義區');
    text('income', money(state.income));
    text('done', state.completed + ' 單');
    const speed = Math.round(Math.abs(state.player.speed) * 3.6);
    text('speed', speed);
    const tach = Math.min(100, speed * 1.28) + '%';
    if (tach !== lastTach) {
      el.tach.style.width = tach;
      lastTach = tach;
    }
    text('warning', state.warning || '');
    show('warning', Boolean(state.warning));
    const proof = state.lastDelivery;
    const showProof = Boolean(
      proof && state.shiftTime - proof.time < 4.2 && state.notice.startsWith('送達！'),
    );
    show('deliveryProof', showProof);
    if (showProof) {
      text('proofAmount', '+ NT$ ' + proof.earned);
      text(
        'proofTip',
        '★'.repeat(proof.stars) +
          (proof.offeredBonus ? '　加給 $' + proof.bonus : '') +
          (proof.tip ? '　小費 NT$ ' + proof.tip : ''),
      );
    }
    text('notice', state.notice || '');
    show('notice', Boolean(state.notice) && !showProof);
    const now = performance.now();
    const atlasChanged =
      expanded &&
      (lastAtlasRoute !== state.route ||
        el.big.clientWidth !== lastAtlasWidth ||
        el.big.clientHeight !== lastAtlasHeight);
    if ((!expanded && now - lastMapTime >= 100) || expanded !== previousMapOpen || atlasChanged) {
      if (expanded) {
        lastAtlasRoute = state.route;
        lastAtlasWidth = el.big.clientWidth;
        lastAtlasHeight = el.big.clientHeight;
      }
      paintMap(expanded ? el.big : el.mini, state, expanded);
      lastMapTime = now;
    }
    previousMapOpen = expanded;
  }
  return { render, touch, setEdition };
}
