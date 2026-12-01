import './stations.css';
import {
  palettes,
  titles,
  tracks,
  poster,
  drawJoin,
  drawFloor,
  drawWave,
  drawFilm,
  drawTicket,
} from './film-art.js';
import { createSound } from './film-sound.js';

const spots = {
  exit: ['六號出口', 'ENTRY GATE', '放映員阿珠', '先空下片名。我們跑一趟街，回來就有電影了。'],
  red: ['西門紅樓', 'LOCATION SHOOT', '場記阿梅', '留住八個角，再替這棟房子接上另一半。'],
  cinema: ['武昌街電影街', 'BILLBOARD STUDIO', '看板師傅阿城', '遠遠就要看得見。先接好屋頂那條線。'],
  ink: ['美國街', 'COLOUR LAB', '套印師小夏', '兩罐墨，三張版。讓這條街染上你的片頭色。'],
  sound: ['漢中街角', 'FIELD RECORDING', '錄音助理小雨', '腳下有低音，鐵門有沙沙聲。你來排拍子。'],
  park: ['電影主題公園', 'OPEN-AIR CINEMA', '放映員阿珠', '這張票繞了一圈，現在輪到你的片子。'],
};
const ready = (p) => Boolean(p.ticket && p.photo && p.title && p.colors?.length === 2 && tracks[p.track]);
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
function loadImage(url) {
  return new Promise((ok, fail) => {
    if (!url) return fail(new Error('Missing frame'));
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('Unreadable frame'));
    img.src = url;
  });
}

export function openStation({
  id,
  host,
  progress,
  capture,
  commit,
  commitPhoto,
  close,
  setTime,
  isMuted,
  setMuted,
  getTime,
  setScreenCanvas,
}) {
  const s = spots[id],
    p = {
      ...progress,
      colors: [...(progress.colors || [])],
      discoveries: [...(progress.discoveries || [])],
    };
  let localMute = Boolean(isMuted);
  const muted = () => (typeof isMuted === 'function' ? isMuted() : localMute);
  const sound = createSound(muted);
  const events = new AbortController();
  let live = true,
    tick = 0,
    revision = 0,
    unhook = () => {};
  const shell = el('section', 'xp-work');
  if (!host.closest('dialog')) {
    shell.setAttribute('role', 'dialog');
    shell.setAttribute('aria-modal', 'true');
    shell.setAttribute('aria-label', s[0] + '製作台');
  }
  const head = el('header', 'xp-w-head');
  const slate = el('div', 'xp-w-slate');
  slate.innerHTML = '<i></i><b></b><i></i><b></b>';
  const location = el('span', 'xp-w-loc', s[0]);
  location.append(el('small', '', s[1]));
  const x = el('button', 'xp-w-x', '×');
  x.type = 'button';
  x.setAttribute('aria-label', '關閉工作台');
  x.addEventListener('click', leave);
  const speaker = el('button', 'xp-w-speaker', s[2]);
  speaker.type = 'button';
  speaker.setAttribute('aria-expanded', 'false');
  speaker.setAttribute('aria-label', '聽' + s[2] + '說話');
  const speech = el('p', 'xp-w-speech', s[3]);
  speech.id = 'station-dialogue';
  speech.hidden = true;
  speaker.setAttribute('aria-controls', speech.id);
  speaker.addEventListener('click', () => {
    speech.hidden = !speech.hidden;
    speaker.setAttribute('aria-expanded', String(!speech.hidden));
  });
  head.append(slate, location, speaker, x);
  const body = el('div', 'xp-w-body'),
    status = el('div', 'xp-w-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  shell.append(head, speech, body, status);
  host.replaceChildren(shell);
  host.classList.add('xp-station-host');
  const statButton = (container, label, fn, kind = '', data = '') => {
    const b = el('button', 'xp-w-btn ' + kind, label);
    b.type = 'button';
    if (data) b.dataset.action = data;
    b.addEventListener('click', fn);
    container.append(b);
    return b;
  };
  function setStatus(msg) {
    status.textContent = msg;
  }
  function stopSequence() {
    cancelAnimationFrame(tick);
    tick = 0;
    unhook();
    unhook = () => {};
    sound.stop();
  }
  function clean() {
    if (!live) return;
    live = false;
    revision++;
    stopSequence();
    events.abort();
    host.classList.remove('xp-station-host');
    if (shell.parentNode === host) shell.remove();
  }
  function leave() {
    clean();
    close?.();
  }
  function begin(title, desc) {
    const last = document.activeElement?.dataset?.action;
    revision++;
    stopSequence();
    body.replaceChildren();
    status.textContent = '';
    const intro = el('div', 'xp-w-intro');
    const h = el('h2', '', title);
    h.tabIndex = -1;
    intro.append(h);
    if (desc) intro.append(el('p', '', desc));
    body.append(intro);
    const content = el('div', 'xp-w-content');
    body.append(content);
    queueMicrotask(() => {
      if (!live || !content.isConnected) return;
      const restore =
        last && [...content.querySelectorAll('[data-action]')].find((b) => b.dataset.action === last);
      (restore || h).focus({ preventScroll: true });
    });
    return content;
  }
  function workbench(container) {
    const stage = el('div', 'xp-w-stage');
    const c = el('canvas', 'xp-w-canvas');
    c.width = 720;
    c.height = 405;
    c.setAttribute('role', 'img');
    stage.append(c);
    container.append(stage);
    return { stage, c };
  }
  function controls(container) {
    const r = el('div', 'xp-w-controls');
    container.append(r);
    return r;
  }
  function actions(container) {
    const r = el('div', 'xp-w-actions');
    container.append(r);
    return r;
  }
  function tag(container, text) {
    container.append(el('div', 'xp-w-legend', text));
  }
  function save(patch) {
    try {
      if (commit(patch) === false) throw new Error('Save failed');
    } catch {
      setStatus('這次沒能保存。請確認瀏覽器允許儲存，再按一次。');
      return false;
    }
    Object.assign(p, patch);
    return true;
  }
  async function storeFrame(button, patch) {
    if (!commitPhoto) return save(patch);
    const version = revision;
    button.disabled = true;
    setStatus('正在把這格底片放進相簿…');
    try {
      if ((await commitPhoto(patch)) === false) throw new Error('Photo storage failed');
      if (!live || revision !== version) return false;
      Object.assign(p, patch);
      return true;
    } catch {
      if (live && revision === version) {
        setStatus('底片暫時無法寫入相簿。這格畫面還在，請再按一次重試。');
        button.disabled = false;
      }
      return false;
    }
  }
  function discover(id) {
    if (p.discoveries.includes(id)) return true;
    return save({ discoveries: [...p.discoveries, id] });
  }
  function success(title, desc, art) {
    const cont = begin(title, desc);
    if (art) art(cont);
    statButton(actions(cont), '收好，回到街上', leave, 'xp-primary', 'street');
  }
  function blocked(text) {
    const cont = begin('還缺一段底片', text);
    const band = el('div', 'xp-w-band');
    band.append(el('b', '', '放映員阿珠'), el('span', '', '票夾會記住你帶回來的每一份素材。'));
    cont.append(band);
    statButton(actions(cont), '回街上繼續製作', leave, 'xp-primary', 'street');
  }
  function missing() {
    return [!p.title && '武昌街的看板', !p.colors?.length && '美國街的套印片頭', !p.track && '漢中街角的配樂']
      .filter(Boolean)
      .join('、');
  }
  function audioControl(row) {
    if (!setMuted) return;
    const button = statButton(
      row,
      '',
      () => {
        localMute = !muted();
        setMuted(localMute);
        if (localMute) sound.stop();
        else sound.wake();
        update();
      },
      '',
      'audio'
    );
    function update() {
      button.textContent = muted() ? '開啟音效' : '關閉音效';
      button.setAttribute('aria-pressed', String(!muted()));
    }
    update();
  }
  function statChip(row, label, selected, fn, key) {
    const b = statButton(row, label, fn, 'xp-choice', key);
    b.setAttribute('aria-pressed', String(selected));
    return b;
  }
  function accessibility(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      leave();
      return;
    }
    if (event.key !== 'Tab' || !live) return;
    const f = [...shell.querySelectorAll('button:not([disabled]),input:not([disabled]),a[href]')].filter(
      (x) => x.offsetParent !== null
    );
    if (!f.length) return;
    const current = document.activeElement;
    if (event.shiftKey && (!f.includes(current) || current === f[0])) {
      event.preventDefault();
      f.at(-1).focus();
    } else if (!event.shiftKey && current === f.at(-1)) {
      event.preventDefault();
      f[0].focus();
    }
  }
  document.addEventListener('keydown', accessibility, { capture: true, signal: events.signal });

  function camera() {
    const first = id === 'exit',
      label = first ? '彩虹與六號出口' : '紅樓八角立面';
    const cont = begin(
      first ? '拍下第一格' : '替紅樓留一個開場',
      first
        ? '放映員遞來一張空白票。把彩虹與入口一起收進鏡頭，按快門領票。'
        : '移動底片取景，讓中央標記對上立面，再按下快門。這張照片會成為首映的第一個鏡頭。'
    );
    const { stage, c } = workbench(cont);
    c.setAttribute('aria-label', label + '的相機取景畫面');
    const bounds = el('div', 'xp-w-viewfinder');
    bounds.innerHTML = '<span>REC</span><i></i><span>35 MM</span>';
    stage.append(bounds);
    const guide = el('i', 'xp-w-camera-mark');
    guide.setAttribute('aria-hidden', 'true');
    stage.append(guide);
    const field = el('label', 'xp-w-range');
    field.append(el('span', '', '取景位置'));
    const pan = el('input');
    pan.type = 'range';
    pan.min = '-100';
    pan.max = '100';
    pan.value = first ? '0' : '54';
    pan.step = '1';
    field.append(pan);
    const meter = el('output', '', '');
    field.append(meter);
    cont.append(field);
    const lenses = controls(cont);
    lenses.setAttribute('role', 'group');
    lenses.setAttribute('aria-label', '鏡頭焦段');
    const focalLengths = [
      [28, '廣角', 1.09],
      [35, '標準', 1.25],
      [50, '近景', 1.62],
    ];
    let focal = 1,
      img = null,
      orient = 0;
    const lensButtons = focalLengths.map(([length, name], index) =>
      statChip(
        lenses,
        length + ' mm・' + name,
        index === focal,
        () => {
          focal = index;
          paint();
        },
        'lens-' + length
      )
    );
    const row = actions(cont);
    const shot = statButton(
      row,
      '按下快門',
      async () => {
        if (!img) return;
        if (Math.abs(orient) > 0.28) {
          setStatus('中央十字還在立面外。把取景位置往「對準」移一點。');
          return;
        }
        const actual = c.toDataURL('image/jpeg', 0.79);
        if (first) {
          if ((await storeFrame(shot, { ticket: true, entryPhoto: actual })) && live)
            success('首映券已入袋', '彩虹落在第一格底片。接下來，去紅樓廣場拍電影的開場。', (out) =>
              filmStill(out, actual, '六號出口・開機照')
            );
        } else {
          floorPuzzle(actual);
        }
      },
      'xp-primary',
      'shutter'
    );
    shot.disabled = true;
    function paint() {
      orient = Number(pan.value) / 100;
      meter.textContent = Math.abs(orient) <= 0.28 ? '已對準' : orient > 0 ? '往左調' : '往右調';
      bounds.classList.toggle('xp-ready', Math.abs(orient) <= 0.28);
      const [length, , enlargement] = focalLengths[focal];
      bounds.lastElementChild.textContent = length + ' MM';
      lensButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === focal)));
      guide.style.left = 50 - orient * (enlargement - 1) * 50 + '%';
      if (!img) return;
      const ctx = c.getContext('2d'),
        sc = Math.max(c.width / img.width, c.height / img.height) * enlargement;
      const w = img.width * sc,
        h = img.height * sc;
      ctx.drawImage(img, (c.width - w) / 2 - (orient * (w - c.width)) / 2, (c.height - h) / 2, w, h);
    }
    pan.addEventListener('input', paint);
    paint();
    function read() {
      const ver = revision;
      shot.disabled = true;
      setStatus('正在裝入底片…');
      let src;
      try {
        src = capture(id);
      } catch {
        /* browser context may be temporarily lost */
      }
      loadImage(src)
        .then((image) => {
          if (!live || ver !== revision) return;
          img = image;
          paint();
          shot.disabled = false;
          setStatus('');
        })
        .catch(() => {
          if (!live || ver !== revision) return;
          setStatus('取景框沒有收到街景。回到地標廣場，靠近標記再試一次。');
          if (!row.querySelector('[data-action="retry"]')) statButton(row, '重新取景', read, '', 'retry');
        });
    }
    read();
  }
  function filmStill(cont, src, caption) {
    const fig = el('figure', 'xp-w-still'),
      image = el('img');
    image.src = src;
    image.alt = caption;
    fig.append(image, el('figcaption', '', caption));
    cont.append(fig);
  }
  function floorPuzzle(photo) {
    const cont = begin('把兩棟樓拼在一起', '轉正十字樓，把它沿著虛線接回八角樓。');
    const { c } = workbench(cont);
    c.setAttribute('aria-label', '八角形與十字形建築的拼合圖');
    let turned = true,
      docked = false;
    const row = controls(cont),
      foot = actions(cont);
    statButton(
      row,
      '↻ 旋轉十字樓',
      () => {
        turned = !turned;
        docked = false;
        draw();
      },
      '',
      'rotate'
    );
    statButton(
      row,
      '← 接合圖紙',
      () => {
        docked = true;
        draw();
        if (turned) setStatus('十字樓的長翼要沿虛線向右延伸。試著旋轉。');
      },
      '',
      'join'
    );
    const stamp = statButton(
      foot,
      '收進開場底片',
      async () => {
        if (!docked || turned) {
          setStatus('先將十字樓轉正並接合兩張圖紙。');
          return;
        }
        const time = typeof getTime === 'function' ? getTime() : getTime;
        const dusk = time === 'dusk' && !p.discoveries.includes('dusk');
        const patch = dusk ? { photo, discoveries: [...p.discoveries, 'dusk'] } : { photo };
        if ((await storeFrame(stamp, patch)) && live)
          success(
            '開場鏡頭已剪好',
            dusk
              ? '斜陽也印上了票背。看板、套印、收聲三間工作室已開門。'
              : '看板、套印、收聲三間工作室已開門。下一站由你決定。',
            (out) => filmStill(out, photo, '西門紅樓・首映開場')
          );
      },
      'xp-primary',
      'keep-photo'
    );
    function draw() {
      drawFloor(c, turned, docked);
      stamp.disabled = turned || !docked;
      setStatus(!turned && docked ? '八角樓與十字樓已接合。' : '');
    }
    draw();
  }

  function cinema() {
    const cont = begin('把街角放大成看板', '選個片名，再輕點三塊畫板，讓屋頂與地平線跨過接縫。');
    const { c } = workbench(cont);
    c.setAttribute('aria-label', '可調整三塊接縫的原創電影海報');
    const state = { title: p.title || titles[0], panels: [1, 2, 1] };
    const inputRow = el('label', 'xp-w-field');
    inputRow.append(el('span', '', '你的片名'));
    const input = el('input');
    input.maxLength = 12;
    input.value = state.title;
    input.autocomplete = 'off';
    inputRow.append(input);
    cont.append(inputRow);
    const pick = el('div', 'xp-w-picks');
    cont.append(pick);
    titles.forEach((t) =>
      statButton(
        pick,
        t,
        () => {
          input.value = t;
          state.title = t;
          draw();
        },
        'xp-choice',
        'title-' + t
      )
    );
    const panelRow = controls(cont);
    const pads = ['A', 'B', 'C'].map((ch, i) =>
      statButton(
        panelRow,
        '移動 ' + ch + ' 板',
        () => {
          state.panels[i] = (state.panels[i] + 1) % 3;
          draw();
        },
        '',
        'panel-' + ch
      )
    );
    const footer = actions(cont);
    statButton(
      footer,
      '掛上街頭看板',
      () => {
        if (!state.title) {
          input.focus();
          setStatus('替你的電影留個片名。');
          return;
        }
        if (state.panels.some((x) => x !== 0)) {
          setStatus('接縫還有高低差。對齊的畫板會亮起圓點。');
          return;
        }
        if (save({ title: state.title }))
          success('看板掛上了', '走近電影街，就能看見你替這部片留下的名字。', (out) => {
            const { c } = workbench(out);
            poster(c.getContext('2d'), {
              title: p.title,
              colors: p.colors.length === 2 ? p.colors : undefined,
            });
            c.setAttribute('aria-label', '完成的電影看板');
          });
      },
      'xp-primary',
      'hang'
    );
    function draw() {
      drawJoin(c, state);
      pads.forEach((pad, i) => {
        pad.textContent = (state.panels[i] === 0 ? '● ' : '↕ ') + '移動 ' + 'ABC'[i] + ' 板';
        pad.classList.toggle('xp-aligned', state.panels[i] === 0);
      });
      pick
        .querySelectorAll('button')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === state.title)));
      setStatus(state.panels.every((x) => x === 0) ? '三道輪廓都接上了，可以掛出看板。' : '');
    }
    c.addEventListener('click', (e) => {
      const r = c.getBoundingClientRect(),
        i = Math.min(2, Math.floor(((e.clientX - r.left) / r.width) * 3));
      pads[i]?.click();
    });
    input.addEventListener('input', () => {
      state.title = input.value.trim();
      draw();
    });
    draw();
  }
  function ink() {
    const cont = begin('為片頭套上兩色', '選擇底色和面色，依序壓下底色版、輪廓版和黑線版。');
    const { c } = workbench(cont);
    c.setAttribute('aria-label', '目前層數及配色的套印稿');
    let chosen = p.colors.length === 2 ? [...p.colors] : [palettes[0][1], palettes[1][1]],
      layers = 0,
      misaligned = false;
    const inputs = el('div', 'xp-w-inks');
    cont.append(inputs);
    const buttons = [[], []];
    [0, 1].forEach((i) => {
      const fs = el('fieldset', 'xp-w-inkrow');
      fs.append(el('legend', '', i === 0 ? '面色油墨' : '底色油墨'));
      inputs.append(fs);
      palettes.forEach(([name, color, shape]) => {
        const btn = statChip(
          fs,
          shape + ' ' + name,
          false,
          () => {
            if (layers === 3) layers = 0;
            if (chosen[1 - i] === color) chosen[1 - i] = chosen[i];
            chosen[i] = color;
            layers = 0;
            misaligned = false;
            draw();
          },
          'ink-' + i + '-' + name
        );
        btn.style.setProperty('--swatch', color);
        buttons[i].push(btn);
      });
    });
    const row = actions(cont);
    const pull = statButton(
      row,
      '',
      () => {
        if (layers < 3) {
          layers++;
          misaligned = false;
          draw();
          return;
        }
        if (save({ colors: chosen }))
          success('片頭剛剛晾好', '巷口已掛出這張套色海報，首映時會逐層印到銀幕上。', (out) => {
            const { c } = workbench(out);
            poster(c.getContext('2d'), { colors: chosen, title: p.title || '今晚首映' });
            c.setAttribute('aria-label', '已完成的雙色套印片頭');
          });
      },
      'xp-primary',
      'print'
    );
    const proof = statButton(
      row,
      '看偏版試樣',
      () => {
        misaligned = !misaligned;
        draw();
        if (misaligned && discover('misprint')) setStatus('底色與輪廓錯開了一格。你收到了「錯版」票背暗記。');
      },
      '',
      'proof'
    );
    function draw() {
      poster(c.getContext('2d'), {
        colors: chosen,
        title: p.title || '今晚首映',
        layers: misaligned ? 3 : layers,
        offset: misaligned ? 8 : 0,
      });
      buttons.forEach((group, i) =>
        group.forEach((b, j) => b.setAttribute('aria-pressed', String(chosen[i] === palettes[j][1])))
      );
      pull.textContent = ['壓下底色版', '壓下輪廓版', '壓下黑線版', '掛出套印片頭'][layers];
      proof.textContent = misaligned ? '回到正片' : '看偏版試樣';
      setStatus('已套印 ' + layers + ' / 3 層');
    }
    draw();
  }
  function record() {
    const cont = begin('替街角編一段節拍', '分別採下鞋底和鐵門的聲紋，再替兩段街聲選一種剪法。');
    const { c } = workbench(cont);
    c.setAttribute('aria-label', '上軌為短促腳步波形，下軌為拖長的鐵門刷聲');
    const sources = new Set(),
      mixRows = [],
      options = controls(cont),
      mixButtonRow = controls(cont);
    let mix = p.track || 'steps',
      sequence = 0;
    const samples = ['steps', 'shutter'].map((source, i) =>
      statButton(
        options,
        '',
        () => {
          sequence++;
          sound.stop();
          sound.sample(source);
          sources.add(source);
          draw();
          setStatus(i === 0 ? '收下鞋底的「咚、咚」。' : '收下鐵門的「沙——喀」。');
        },
        '',
        'sample-' + source
      )
    );
    for (const name of Object.keys(tracks)) {
      mixRows.push(
        statChip(
          mixButtonRow,
          tracks[name][0] + ' · ' + tracks[name][1] + ' BPM',
          mix === name,
          () => {
            mix = name;
            draw();
            preview();
          },
          'mix-' + name
        )
      );
    }
    const foot = actions(cont);
    const keep = statButton(
      foot,
      '收進聲軌',
      () => {
        if (sources.size !== 2) {
          setStatus('先採下上、下兩軌的聲紋。');
          return;
        }
        if (save({ track: mix }))
          success('街聲已收進片盒', '你的版本會在公園首映時響起。', (out) => {
            const { c } = workbench(out);
            drawWave(c, mix, 0.54);
            c.setAttribute('aria-label', tracks[mix][0] + '街角雙聲軌');
          });
      },
      'xp-primary',
      'keep-sound'
    );
    const hear = statButton(foot, '試聽四拍', preview, '', 'preview');
    audioControl(foot);
    function preview() {
      const run = ++sequence;
      cancelAnimationFrame(tick);
      sound.stop();
      const start = performance.now(),
        beatMs = 60000 / tracks[mix][1];
      let last = -1;
      const runFrame = (now) => {
        if (!live || sequence !== run || !c.isConnected) return;
        if (document.hidden) {
          sound.stop();
          draw();
          return;
        }
        const b = (now - start) / beatMs;
        if (b >= 4) {
          drawWave(c, mix, 0);
          return;
        }
        const i = Math.floor(b);
        if (last !== i) {
          sound.beat(mix, i);
          last = i;
        }
        drawWave(c, mix, b / 4);
        tick = requestAnimationFrame(runFrame);
      };
      runFrame(start);
    }
    function draw() {
      cancelAnimationFrame(tick);
      drawWave(c, mix, 0.02);
      samples.forEach((b, i) => {
        const k = ['steps', 'shutter'][i];
        b.textContent = (sources.has(k) ? '✓ ' : '＋ ') + (i ? 'B  鐵門刷聲' : 'A  鞋底踏點');
      });
      mixRows.forEach((b, i) => {
        b.disabled = sources.size !== 2;
        b.setAttribute('aria-pressed', String(Object.keys(tracks)[i] === mix));
      });
      keep.disabled = sources.size !== 2;
      hear.disabled = sources.size !== 2;
    }
    draw();
  }
  function projector(canvas, turns, search = null) {
    const c = canvas.getContext('2d');
    const cream = '#f0dcb3',
      teal = '#6db7aa',
      coral = '#eb835e';
    const box = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const path = (points, color) => {
      c.fillStyle = color;
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fill();
    };
    const circle = (x, y, r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    };
    const label = (txt, x, y, size, color) => {
      c.fillStyle = color;
      c.font = 'bold ' + size + 'px "Courier New",monospace';
      c.fillText(txt, x, y);
    };
    c.save();
    c.scale(canvas.width / 720, canvas.height / 405);
    box(0, 0, 720, 405, '#172e30');
    for (let i = 0; i < 75; i++) {
      const x = (i * 91 + 63) % 712,
        y = (i * 61 + 19) % 190;
      circle(x, y, i % 8 === 0 ? 1.5 : 0.65, '#e1c28d');
    }
    circle(581, 70, 26, '#d3bea1');
    circle(591, 63, 25, '#172e30');
    const factory = '#42635a';
    path(
      [
        [35, 210],
        [35, 199],
        [57, 190],
        [57, 199],
        [77, 190],
        [77, 200],
        [93, 191],
        [93, 211],
      ],
      factory
    );
    path(
      [
        [101, 212],
        [104, 165],
        [111, 165],
        [115, 212],
      ],
      factory
    );
    box(103, 165, 10, 4, '#749083');
    for (let i = 0; i < 12; i++) {
      const x = 145 + i * 52,
        h = 16 + ((i * 17) % 29);
      box(x, 214 - h, 43, h, '#31514d');
      box(x + 9, 207 - h, 17, 8, '#31514d');
    }
    box(0, 214, 720, 191, '#213d3b');
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = '#47635b';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, 235 + i * 38);
      c.lineTo(720, 219 + i * 46);
      c.stroke();
    }
    if (search !== null) {
      const x = search * 7.2;
      c.save();
      c.beginPath();
      c.arc(x, 185, 39, 0, Math.PI * 2);
      c.clip();
      c.fillStyle = '#ffe3a83b';
      c.fillRect(x - 40, 145, 81, 83);
      c.restore();
      c.beginPath();
      c.strokeStyle = cream;
      c.lineWidth = 2;
      c.arc(x, 185, 41, 0, Math.PI * 2);
      c.stroke();
      c.textAlign = 'center';
      label('⌖', x, 191, 17, cream);
      c.textAlign = 'left';
    } else {
      const tower = turns > 1 ? cream : '#a7a992';
      path(
        [
          [421, 112],
          [641, 96],
          [641, 228],
          [421, 228],
        ],
        '#182627'
      );
      path(
        [
          [431, 120],
          [630, 106],
          [630, 219],
          [431, 218],
        ],
        tower
      );
      box(438, 227, 6, 35, cream);
      box(622, 227, 6, 36, cream);
      if (turns > 0) {
        const g = c.createLinearGradient(254, 260, 634, 116);
        g.addColorStop(0, '#f8c87c55');
        g.addColorStop(1, '#f8c87c18');
        path(
          [
            [253, 252],
            [630, 113],
            [630, 216],
          ],
          g
        );
      }
      box(138, 227, 103, 67, '#0c2022');
      box(148, 235, 87, 51, '#bd664c');
      box(239, 246, 16, 22, '#99b0a1');
      box(254, 242, 8, 27, '#cbb492');
      box(172, 294, 13, 17, '#152525');
      path(
        [
          [154, 311],
          [196, 311],
          [229, 348],
          [219, 349],
          [182, 320],
          [160, 349],
          [146, 349],
        ],
        '#16272a'
      );
      [150, 210].forEach((x, i) => {
        circle(x, 216, 29, '#122324');
        circle(x, 216, 24, cream);
        circle(x, 216, 18, teal);
        for (let j = 0; j < 5; j++) {
          const ang = (j * Math.PI * 2) / 5 + turns * 0.54 + i;
          circle(x + Math.cos(ang) * 12, 216 + Math.sin(ang) * 12, 4.3, '#23413e');
        }
        circle(x, 216, 3.1, '#233e3b');
      });
      circle(171, 263, 10, '#233c39');
      c.save();
      c.translate(171, 263);
      c.rotate(turns * 1.42);
      box(0, -2, 28, 4, cream);
      circle(29, 0, 6, coral);
      c.restore();
    }
    label('XIMEN   /   OPEN-AIR CINEMA', 24, 33, 13, cream);
    label(search === null ? '35 MM  •  PROJECTOR' : 'SILHOUETTE STUDY', 26, 381, 12, cream);
    c.restore();
  }
  function park() {
    const has = ready(p);
    const cont = begin(
      '在公園架起放映機',
      has
        ? '接好片盒，轉動放映機把手，把自己的電影送上夜場銀幕。'
        : '公園的銀幕正在等片。你可以先找找舊廠的剪影。'
    );
    const { c } = workbench(cont);
    c.setAttribute('aria-label', '露天銀幕、雙盤放映機與舊廠剪影');
    let turns = p.finished ? 3 : 0,
      searching = false;
    const strip = el('div', 'xp-w-strip');
    cont.append(strip);
    for (const [label, built] of [
      ['開場', p.photo],
      ['看板', p.title],
      ['片頭', p.colors?.length === 2],
      ['配樂', p.track],
    ])
      strip.append(el('span', built ? 'xp-complete' : '', (built ? '● ' : '○ ') + label));
    const searchControls = el('div', 'xp-w-search');
    searchControls.hidden = true;
    cont.append(searchControls);
    const searchField = el('label', 'xp-w-range');
    searchField.append(el('span', '', '沿天際線尋找煙囪'));
    const lens = el('input');
    lens.type = 'range';
    lens.min = '0';
    lens.max = '100';
    lens.value = '56';
    searchField.append(lens);
    searchControls.append(searchField);
    lens.addEventListener('input', () => {
      projector(c, turns, Number(lens.value));
      setStatus('');
    });
    statButton(
      searchControls,
      '描下剪影',
      () => {
        if (Math.abs(Number(lens.value) - 15) > 5) {
          setStatus('這裡沒有煙囪。找找左側鋸齒屋頂旁的細長塔身。');
          return;
        }
        if (discover('chimney')) {
          setStatus('煙囪剪影收進「廠影」票背暗記。');
        }
      },
      '',
      'trace'
    );
    const foot = actions(cont);
    if (has) {
      const crank = statButton(
        foot,
        '',
        () => {
          if (turns < 3) {
            turns++;
            searching = false;
            searchControls.hidden = true;
            update();
            setStatus(turns === 3 ? '片齒咬合，夜場就緒。' : '片盤已前進 ' + turns + ' / 3 格。');
          } else play();
        },
        'xp-primary',
        'crank'
      );
      function update() {
        crank.textContent =
          turns === 3 ? (p.finished ? '重播我的首映' : '熄燈，開始首映') : '轉動把手 · ' + turns + '/3';
        projector(c, turns);
      }
      update();
      if (p.finished) statButton(foot, '查看我的票根', ticket, '', 'ticket');
    } else {
      projector(c, turns);
      tag(cont, p.photo ? '等待 ' + missing() : p.ticket ? '先完成紅樓的開場鏡頭。' : '先到六號出口領票。');
      statButton(foot, '回街上備片', leave, 'xp-primary', 'street');
    }
    statButton(
      foot,
      '尋找舊廠剪影',
      () => {
        searching = !searching;
        searchControls.hidden = !searching;
        projector(c, turns, searching ? Number(lens.value) : null);
        setStatus(searching ? '移動觀察鏡，找到煙囪後描下輪廓。' : '');
      },
      '',
      'silhouette'
    );
  }
  function play() {
    const cont = begin(
      '今晚首映',
      p.title + '　／　' + tracks[p.track][0] + '　／　' + tracks[p.track][1] + ' BPM'
    );
    const { c, stage } = workbench(cont);
    stage.classList.add('xp-w-screen');
    c.setAttribute('aria-label', p.title + '的二十秒個人電影');
    const under = el('div', 'xp-w-playback'),
      clock = el('span', '', '00:00 / 00:20'),
      caption = el('span', '', '倒數片頭');
    under.append(caption, clock);
    cont.append(under);
    const row = actions(cont);
    const pause = statButton(
      row,
      '暫停放映',
      () => {
        paused = !paused;
        prev = performance.now();
        pause.textContent = paused ? '繼續放映' : '暫停放映';
        if (paused) sound.stop();
        else sound.wake();
      },
      '',
      'pause'
    );
    pause.disabled = true;
    audioControl(row);
    if (p.finished) statButton(row, '翻開紀念票', ticket, '', 'ticket');
    const ver = revision;
    let paused = false,
      prev = 0,
      elapsed = 0,
      lastBeat = -1,
      projection = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function hidden() {
      prev = performance.now();
      if (document.hidden) sound.stop();
    }
    document.addEventListener('visibilitychange', hidden);
    unhook = () => {
      document.removeEventListener('visibilitychange', hidden);
      if (projection) setScreenCanvas?.(null);
    };
    setTime?.('night');
    sound.wake();
    loadImage(p.photo)
      .then((img) => {
        if (!live || ver !== revision) return;
        pause.disabled = false;
        projection = true;
        setScreenCanvas?.(c);
        function frame(now) {
          if (!live || ver !== revision) return;
          if (prev && !paused && !document.hidden) elapsed += Math.min((now - prev) / 1000, 0.25);
          prev = now;
          if (!paused && !document.hidden) {
            const stage =
              elapsed < 3
                ? '倒數片頭'
                : elapsed < 9
                  ? '外景・西門紅樓'
                  : elapsed < 15.5
                    ? '片頭・三層套印'
                    : '劇終・街角的聲音';
            caption.textContent = stage;
            clock.textContent = '00:' + String(Math.floor(elapsed)).padStart(2, '0') + ' / 00:20';
            drawFilm(c, p, img, elapsed, reduced);
            const beat = Math.floor((elapsed * tracks[p.track][1]) / 60);
            if (beat !== lastBeat) {
              sound.beat(p.track, beat);
              lastBeat = beat;
            }
            if (elapsed >= 20) {
              sound.stop();
              if (p.finished || save({ finished: true })) ticket();
              else {
                pause.disabled = true;
                statButton(
                  row,
                  '再次保存首映',
                  () => {
                    if (save({ finished: true })) ticket();
                  },
                  'xp-primary',
                  'retry-finish'
                );
              }
              return;
            }
          }
          tick = requestAnimationFrame(frame);
        }
        tick = requestAnimationFrame(frame);
      })
      .catch(() => {
        if (!live || ver !== revision) return;
        setStatus('無法讀取開場鏡頭。可以回紅樓重新拍攝。');
        statButton(row, '回到街上', leave, 'xp-primary', 'street');
      });
  }
  function ticket() {
    const cont = begin('電影散場，票根留下', '把紅樓那格底片、片名、油墨與節拍，一起帶回家。');
    const { c, stage } = workbench(cont);
    c.width = 1176;
    c.height = 590;
    stage.classList.add('xp-w-ticket');
    c.setAttribute(
      'aria-label',
      '首映紀念票：' +
        p.title +
        '，配樂' +
        tracks[p.track][0] +
        '，已收集 ' +
        p.discoveries.length +
        ' 個票背暗記'
    );
    const row = actions(cont);
    const download = statButton(
      row,
      '下載票根 PNG',
      () => {
        c.toBlob((blob) => {
          if (!blob) {
            setStatus('票根未能輸出，請再試一次。');
            return;
          }
          const url = URL.createObjectURL(blob),
            a = document.createElement('a');
          a.href = url;
          a.download = '西門町首映票根-' + p.title.replace(/[\\/:*?"<>|]/g, '') + '.png';
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 15000);
        }, 'image/png');
      },
      'xp-primary',
      'download'
    );
    download.disabled = true;
    const ver = revision;
    loadImage(p.photo)
      .then((img) => {
        if (live && ver === revision) {
          drawTicket(c, p, img);
          download.disabled = false;
        }
      })
      .catch(() => {
        if (live && ver === revision) {
          drawTicket(c, p, null);
          download.disabled = false;
          setStatus('底片目前無法讀取，票面使用你印的電影海報。');
        }
      });
    statButton(row, '再看一次', play, '', 'replay');
    statButton(row, '回到街上', leave, '', 'street');
  }
  if (id === 'exit') camera();
  else if (id === 'park') park();
  else if (!p.ticket) blocked('先到六號出口，拍一張開機照，向放映員領取空白首映券。');
  else if (id === 'red') camera();
  else if (!p.photo) blocked('先到紅樓廣場，拍下八角立面，拼合兩棟樓的平面圖。');
  else if (id === 'cinema') cinema();
  else if (id === 'ink') ink();
  else if (id === 'sound') record();
  return clean;
}
