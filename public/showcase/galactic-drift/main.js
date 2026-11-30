import { createFlight } from './flight.js';
import { createSound } from './sound.js';

const chapters = [
  {
    at: .16, title: '地球晨線', english: 'Orbital Dawn', label: 'Earth limb',
    heading: ['Orbital', 'Dawn.'], description: '觀測窗下，城市的燈還亮著。第一束陽光沿著地球的弧面移動，把雲頂一層層染亮。',
    file: 'orbit', feature: '晨昏線', caption: '01 / Orbit',
    notes: [
      '先沿著那條細亮的弧線看，再把視線移向夜面。海岸旁的城市仍透著暖光，捲起的雲頂已經接住了清晨。',
      '從地面看，日出發生在一處地平線上。從軌道回望，白晝和黑夜同時攤開，晨光只占眼前這顆行星的一條窄邊。',
    ],
  },
  {
    at: .45, title: '恆星育嬰室', english: 'Stellar Nursery', label: 'Dust pillars',
    heading: ['Stellar', 'Nursery.'], description: '鏡頭越過塵柱的陰影。幾顆年輕的星藏在雲後，光從裂隙間一點一點透出。',
    file: 'nebula', feature: '星塵柱', caption: '02 / Nebula',
    notes: [
      '找找畫面裡最暗的幾條縫。濃密的塵埃擋住了後方的可見光，旁邊較薄的雲層卻亮起來，勾出一道起伏的邊。',
      '航程在這裡放慢。順著塵柱往明亮的一側看，星點有時幾乎埋進霧裡，有時又從雲緣清楚地露出來。',
    ],
  },
  {
    at: .75, title: '銀河旋臂', english: 'Spiral Arms', label: 'Galactic core',
    heading: ['Spiral', 'Arms.'], description: '從銀河之外回望，剛才穿行的星與塵都收進一圈旋臂。中央的暖光浮在深黑之中。',
    file: 'galaxy', feature: '銀河核心', caption: '03 / Galaxy',
    notes: [
      '視野拉遠後，星系像一張傾斜的圓盤。先找到溫暖的中央隆起，再沿著亮點與暗塵相鄰的邊界，往外描出旋臂。',
      '這是從銀河之外回望的藝術想像。航程在這裡折返，沿途最後一次看到的那條弧，會接回觀測窗外地球的晨光。',
    ],
  },
];

const byId = id => document.getElementById(id);
const plates = [...document.querySelectorAll('.plate')];
const stops = [...document.querySelectorAll('.stop')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const canvas = byId('flight');
const dialog = byId('log');
const sound = createSound();
const meter = byId('meter');
const percent = byId('percent');
const marker = byId('marker');
const markerName = marker.querySelector('.marker-name');
const text = Object.fromEntries(['eyebrow', 'line-one', 'line-two', 'intro', 'action-label', 'hint'].map(id => [id, byId(id)]));

let activePart = -2;
let currentChapter = 0;
let logChapter = 0;
let flight = null;
let nextFrame = 0;
let progress = 0;
let previousRange = 0;
let lastRender = -Infinity;
let lastPercent = -1;
let lastFrame = 0;
let flightTime = 0;
let pointerX = 0, pointerY = 0, aimX = 0, aimY = 0;
let positionDirty = true;

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

function travelTo(position) {
  const range = document.documentElement.scrollHeight - innerHeight;
  window.scrollTo({ top: Math.round(range * position), behavior: motion.matches ? 'instant' : 'smooth' });
}

function changePart(part, chapter) {
  const entry = chapters[chapter];
  const opening = part === -1;
  const returning = part === 3;
  const heading = opening ? ['Galactic', 'Drift.'] : returning ? ['Homeward', 'Bound.'] : entry.heading;
  text['line-one'].textContent = heading[0];
  text['line-two'].textContent = heading[1];
  text.eyebrow.textContent = opening ? '銀河漂航' : returning ? '返回觀測站' : entry.title;
  text.intro.textContent = opening ? '從地球的晨光啟航，穿過星雲，回望整座銀河。' : returning ? '銀河漸遠，舷窗邊又透出熟悉的晨光。這趟航程，回到了起點。' : entry.description;
  text['action-label'].textContent = opening ? '開始航行' : returning ? '再次啟航' : ['飛往星雲', '飛往銀河', '返回觀測站'][chapter];
  text.hint.textContent = opening ? '捲動啟航' : returning ? '繼續捲動回到起點' : '捲動前行';
  markerName.textContent = entry.label;
  marker.dataset.field = entry.file;
  marker.setAttribute('aria-label', '閱讀' + entry.feature + '的觀測手記');
  stops.forEach((stop, i) => {
    stop.classList.toggle('is-current', i === chapter);
    if (i === chapter) stop.setAttribute('aria-current', 'step');
    else stop.removeAttribute('aria-current');
    plates[i].classList.toggle('is-active', i === chapter);
  });
  if (activePart !== -2 && !motion.matches) {
    byId('copy').animate([{ opacity: .2, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
  }
  activePart = part;
  currentChapter = chapter;
}

function followScroll() {
  const range = document.documentElement.scrollHeight - innerHeight;
  if (previousRange > 0 && range !== previousRange) {
    // Rotating the screen changes the document length while the voyage stays put.
    window.scrollTo({ top: Math.round(progress * range), behavior: 'instant' });
  }
  previousRange = range;
  progress = range > 0 ? Math.max(0, Math.min(1, scrollY / range)) : 0;
  if (range > 0 && scrollY >= range - 1 && !dialog.open) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    progress = 0;
  }
  const part = progress < .064 || progress >= .988 ? -1
    : progress < .317 ? 0 : progress < .617 ? 1 : progress < .90 ? 2 : 3;
  const chapter = part === 3 ? (progress < .947 ? 2 : 0) : Math.max(0, part);
  if (part !== activePart || chapter !== currentChapter) changePart(part, chapter);
  meter.style.transform = 'scaleX(' + progress + ')';
  const whole = Math.floor(progress * 100);
  if (whole !== lastPercent) {
    percent.textContent = String(whole).padStart(3, '0');
    lastPercent = whole;
  }
  sound.setProgress(progress);
}

function frame(now) {
  nextFrame = 0;
  if (document.hidden) return;
  const changed = positionDirty;
  if (changed) {
    positionDirty = false;
    followScroll();
  }
  const dt = lastFrame ? Math.min((now - lastFrame) / 1000, .1) : 0;
  lastFrame = now;
  if (flight && !dialog.open) {
    if (!motion.matches) flightTime += dt;
    const ease = 1 - Math.exp(-dt * 7);
    pointerX += (aimX - pointerX) * ease;
    pointerY += (aimY - pointerY) * ease;
    if (changed || now - lastRender > 1000 / 30 - 1) {
      flight.render(progress, flightTime, pointerX, pointerY);
      lastRender = now;
    }
    if (!motion.matches) nextFrame = requestAnimationFrame(frame);
  }
}

function invalidate() {
  positionDirty = true;
  if (!nextFrame && !document.hidden) nextFrame = requestAnimationFrame(frame);
}

addEventListener('scroll', invalidate, { passive: true });
addEventListener('resize', invalidate);
motion.addEventListener('change', invalidate);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(nextFrame);
    nextFrame = 0;
  } else {
    lastFrame = 0;
    invalidate();
  }
});
addEventListener('pointermove', event => {
  if (!finePointer.matches || motion.matches) return;
  aimX = (event.clientX / innerWidth) * 2 - 1;
  aimY = (event.clientY / innerHeight) * 2 - 1;
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { aimX = aimY = 0; });

byId('home').addEventListener('click', () => travelTo(0));
stops.forEach((stop, i) => stop.addEventListener('click', () => travelTo(chapters[i].at)));
byId('action').addEventListener('click', () => {
  if (activePart === 3) travelTo(1);
  else if (activePart === 2) travelTo(.93);
  else travelTo(chapters[activePart + 1].at);
});

byId('sound').addEventListener('click', event => {
  const button = event.currentTarget;
  const desired = button.getAttribute('aria-pressed') !== 'true';
  const enabled = sound.setEnabled(desired);
  button.setAttribute('aria-pressed', String(enabled));
  byId('sound-label').textContent = enabled ? '聲音開啟' : desired ? '音效無法使用' : '聲音關閉';
});

function showLogPage(index) {
  logChapter = (index + chapters.length) % chapters.length;
  const entry = chapters[logChapter];
  byId('log-count').textContent = '觀測手記 ' + String(logChapter + 1).padStart(2, '0');
  byId('log-title').textContent = entry.title;
  byId('log-en').textContent = entry.english;
  const photo = byId('log-image');
  photo.src = 'assets/' + entry.file + '.webp';
  photo.alt = entry.feature + '的太空想像圖';
  byId('log-caption').textContent = entry.caption + ' · 太空想像圖';
  byId('log-prose').replaceChildren(...entry.notes.map(note => {
    const paragraph = document.createElement('p');
    paragraph.textContent = note;
    return paragraph;
  }));
  byId('log-page').textContent = '0' + (logChapter + 1) + ' / 03';
}
function openLog() {
  showLogPage(currentChapter);
  dialog.showModal();
  byId('close').focus({ preventScroll: true });
}
byId('notes').addEventListener('click', openLog);
marker.addEventListener('click', openLog);
byId('close').addEventListener('click', () => dialog.close());
byId('prev-log').addEventListener('click', () => showLogPage(logChapter - 1));
byId('next-log').addEventListener('click', () => showLogPage(logChapter + 1));
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', invalidate);
dialog.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  showLogPage(logChapter + (event.key === 'ArrowRight' ? 1 : -1));
});

followScroll();
Promise.all(plates.map(plate => plate.decode())).then(() => {
  flight = createFlight(canvas, plates, motion);
  if (flight) {
    flight.render(progress, 0);
    canvas.classList.add('is-ready');
    invalidate();
  }
}).catch(() => { /* The still-image presentation also works without a GPU texture. */ });

addEventListener('pagehide', event => {
  if (!event.persisted) {
    cancelAnimationFrame(nextFrame);
    flight?.destroy();
    sound.destroy();
  }
});
addEventListener('pageshow', invalidate);
