// The sections below are read in frontage-local coordinates. Roof traces run
// from the left eave to the right one; raised volumes occupy the roof plan.
const sheet = '#638687', coping = '#e3cfab', frame = '#526462', pane = '#87aaa5';
const cladding = '#a87960', rail = '#869a8a', leaf = '#718958';
export const neighborhoodParts = {};

const roofSections = {
  saltbox: [0, 1, 0.68, 0.34, 0],
  lanternRoof: [0.18, 0.18, 0.86, 0.86, 0.18, 0.18],
  unevenGables: [0, 1, 0.14, 0.65, 0],
  foldedWings: [0.79, 0.16, 0.57, 0.16, 0.79],
  gambrel: [0, 0.72, 1, 0.72, 0],
  raisedGable: [0, 0.23, 0.97, 0.23, 0],
  lowCrown: [0, 0.46, 0.46, 0.46, 0],
  halfVault: [0.22, 0.61, 0.84, 0.97, 1],
  splitSlope: [0.92, 0.57, 0.18, 0.18, 0.51],
  doubleVault: [0, 0.67, 0.8, 0.27, 0.8, 0.67, 0],
  clippedPeak: [0, 0.81, 0.81, 0],
  prayerEaves: [0.55, 0.18, 0.46, 0.9, 0.46, 0.18, 0.55],
  peakAndShed: [0, 0.94, 0.22, 0.15, 0.08],
  valleyClerestory: [0.95, 0.19, 0.19, 0.62],
  tripleRidge: [0, 0.64, 0.2, 0.86, 0.2, 0.64, 0],
  waveEave: [0.68, 0.82, 0.66, 0.31, 0.23, 0.33],
};
for (const [name, heights] of Object.entries(roofSections)) {
  neighborhoodParts[name] = ({ q, w, d, h }) => {
    const span = w + 0.36, run = span / (heights.length - 1);
    const rise = Math.min(3.3, w * 0.22);
    for (let i = 1; i < heights.length; i++) {
      const left = heights[i - 1] * rise, right = heights[i] * rise;
      const x = run * (i - 0.5) - span / 2, y = (left + right) / 2;
      q.r(x, h + 0.3 + y, 0, Math.hypot(run, right - left) + 0.06, 0.23, d + 0.42,
        sheet, 0, Math.atan2(right - left, run));
      if (y > 0.05) q.b(x, h + y / 2 + 0.12, d / 2 - 0.17, run, y, 0.3, rail);
    }
  };
}

// [centre X, centre Z, width, depth, height in metres] for each rooftop volume.
// Adjacent wings can have different heights; setbacks expose usable terraces.
const roofPlans = {
  bookStacks: [[-0.2, 0, 0.37, 0.72, 2.2], [0.16, -0.15, 0.29, 0.41, 1.15]],
  siloPair: [[-0.24, -0.06, 0.23, 0.34, 3.5], [0.12, -0.06, 0.23, 0.34, 2.65]],
  glassLantern: [[0, 0, 0.43, 0.68, 2.7]],
  courtyardWings: [[-0.31, 0.02, 0.19, 0.72, 1.85], [0.31, 0.02, 0.19, 0.72, 1.85], [0, -0.25, 0.43, 0.18, 1.85]],
  cornerLodge: [[0.24, 0.14, 0.33, 0.46, 3.3], [-0.04, 0.21, 0.22, 0.31, 1.8]],
  rooftopStage: [[0, -0.29, 0.76, 0.17, 2.25], [-0.26, -0.05, 0.21, 0.26, 1.1]],
  cornerBeacon: [[-0.27, 0.21, 0.26, 0.37, 4.1]],
  terraceRow: [[-0.27, -0.1, 0.2, 0.48, 1.6], [0, -0.1, 0.2, 0.48, 2.25], [0.27, -0.1, 0.2, 0.48, 1.6]],
  waterworks: [[-0.2, -0.13, 0.31, 0.46, 1.4], [0.18, -0.13, 0.28, 0.46, 3.1]],
  readingLoft: [[-0.08, -0.17, 0.69, 0.39, 1.7], [0.18, 0.09, 0.17, 0.13, 1.7]],
  stairHeadPair: [[-0.28, -0.24, 0.22, 0.31, 2.55], [0.27, 0.22, 0.22, 0.31, 2.55]],
  signalCabin: [[0.25, -0.16, 0.29, 0.4, 2.85], [-0.14, -0.25, 0.36, 0.19, 1.2]],
  dryingLofts: [[-0.15, 0.02, 0.37, 0.66, 2.15], [0.21, 0.02, 0.23, 0.66, 1.15]],
  steppedWings: [[-0.28, -0.05, 0.22, 0.58, 1.4], [-0.05, -0.05, 0.22, 0.58, 2.35], [0.18, -0.05, 0.22, 0.58, 3.4]],
  gardenRoom: [[0, -0.21, 0.6, 0.35, 2.3], [0.24, 0.04, 0.12, 0.16, 1.35]],
  liftShaft: [[0.15, 0.19, 0.26, 0.39, 3.85], [0.15, -0.13, 0.26, 0.21, 1.45]],
};
for (const [name, volumes] of Object.entries(roofPlans)) {
  neighborhoodParts[name] = ({ q, w, d, h }) => {
    for (const [x, z, width, depth, rise] of volumes) {
      q.b(x * w, h + rise / 2 + 0.14, z * d, width * w, rise, depth * d, pane);
      q.b(x * w, h + rise + 0.22, z * d, width * w + 0.37, 0.18, depth * d + 0.32, coping);
    }
  };
}

// Upper-frontage bays, laid out explicitly so a wide assembly can also fit a
// narrow alley house. Channels, lintels, rails and planting project physically.
const bayLayouts = {
  single: [[0, 0.62]],
  double: [[-0.23, 0.36], [0.23, 0.36]],
  offset: [[-0.29, 0.2], [0.12, 0.45]],
  triple: [[-0.32, 0.22], [0, 0.27], [0.32, 0.22]],
};
const bayStyles = {
  Oriel(q, x, y, f, w, h) {
    q.b(x, y, f + 0.32, w, h, 0.76, pane);
    q.b(x, y - h / 2, f + 0.41, w + 0.22, 0.19, 0.89, coping);
    q.b(x, y, f + 0.73, 0.13, h, 0.12, frame);
  },
  Sunhood(q, x, y, f, w, h) {
    q.r(x, y + h / 2, f + 0.59, w, 0.16, 1.32, sheet, 0.16);
    for (const end of [-1, 1]) q.b(x + end * w * 0.47, y, f + 0.32, 0.11, h, 0.82, rail);
  },
  Trellis(q, x, y, f, w, h) {
    q.b(x, y, f + 0.17, w, h, 0.37, cladding);
    q.f(x, y, f + 0.37, w * 0.92, h * 0.9, 0, 'kit-lattice');
    q.b(x, y + h / 2, f + 0.32, w + 0.23, 0.2, 0.78, coping);
  },
  Terrace(q, x, y, f, w, h) {
    const floor = y - h / 2;
    q.b(x, floor, f + 0.66, w, 0.23, 1.38, coping);
    q.b(x, floor + 0.51, f + 1.29, w, 0.86, 0.17, rail);
    q.b(x, floor + 0.99, f + 1.29, w + 0.09, 0.09, 0.22, frame);
  },
  Shutters(q, x, y, f, w, h) {
    q.b(x, y, f + 0.1, w * 0.67, h, 0.23, pane);
    for (const end of [-1, 1]) q.b(x + end * w * 0.42, y, f + 0.22, w * 0.19, h, 0.38, sheet);
  },
  BriseSoleil(q, x, y, f, w, h) {
    for (const level of [-0.36, 0, 0.36]) q.r(x, y + h * level, f + 0.41, w, 0.12, 0.9, coping, -0.19);
  },
  Planter(q, x, y, f, w, h) {
    q.b(x, y, f + 0.22, w, h, 0.5, pane);
    q.b(x, y - h / 2 + 0.12, f + 0.62, w, 0.42, 0.61, cladding);
    q.b(x, y - h / 2 + 0.45, f + 0.62, w * 0.84, 0.35, 0.47, leaf);
  },
  Mosaic(q, x, y, f, w, h) {
    q.b(x, y, f + 0.1, w, h, 0.31, coping);
    q.f(x, y, f + 0.27, w * 0.91, h * 0.89, 0, 'kit-mural');
    q.b(x, y - h / 2, f + 0.27, w + 0.14, 0.16, 0.57, frame);
  },
};
for (const [layoutName, bays] of Object.entries(bayLayouts)) {
  for (const [styleName, draw] of Object.entries(bayStyles)) {
    neighborhoodParts[layoutName + styleName] = ({ q, w, h, f }) => {
      const height = Math.min(4.5, h - 4.1), y = h - height / 2 - 0.15;
      for (const [x, width] of bays) draw(q, x * w, y, f, width * w, height);
    };
  }
}

// Ground-level canopies face the kerb. Each has its own span pattern,
// independent of the storey's windows and the optional side-wall equipment.
const entryStyles = {
  Arcade(q, x, f, w) {
    for (const side of [-1, 1]) q.b(x + side * w * 0.46, 1.54, f + 0.58, 0.23, 2.73, 0.45, cladding);
    q.b(x, 2.95, f + 0.59, w, 0.27, 1.21, coping);
  },
  Sail(q, x, f, w) {
    q.r(x, 2.89, f + 0.72, w, 0.16, 1.53, sheet, 0.17);
    q.b(x, 2.64, f + 1.4, w, 0.27, 0.09, rail);
  },
  Portal(q, x, f, w) {
    for (const side of [-1, 1]) q.r(x + side * w * 0.41, 1.55, f + 0.23, 0.21, 2.84, 0.52, frame, 0, side * 0.09);
    q.b(x, 2.99, f + 0.28, w, 0.22, 0.64, frame);
  },
  Steps(q, x, f, w) {
    for (let i = 0; i < 3; i++) q.b(x, 0.17 + i * 0.08, f + 0.84 - i * 0.34, w, 0.18 + i * 0.14, 0.35, coping);
  },
  Lightbox(q, x, f, w) {
    q.b(x, 2.74, f + 0.69, w, 0.41, 1.45, cladding);
    q.b(x, 2.73, f + 1.43, w * 0.88, 0.22, 0.06, '#ffe2ab');
  },
  Grille(q, x, f, w) {
    q.b(x, 1.64, f - 0.67, w, 2.45, 0.22, frame);
    q.f(x, 1.64, f - 0.54, w * 0.95, 2.3, 0, 'kit-shutter');
    q.b(x, 2.95, f - 0.47, w + 0.11, 0.27, 0.57, rail);
  },
};
for (const [layoutName, bays] of Object.entries(bayLayouts)) {
  for (const [styleName, draw] of Object.entries(entryStyles)) {
    neighborhoodParts[layoutName + styleName] = ({ q, w, f }) => {
      for (const [x, width] of bays) draw(q, x * w, f, width * w);
    };
  }
}

// id, local building type, sign, material, roof, upper frontage, entrance.
export const neighborhoodDesigns = [
  ['pickles', '鹹菜行鹽箱頂街屋', '永豐醬園', 'brick', 'saltbox', 'singleTrellis', 'singleArcade'],
  ['florist', '天窗花房', '朝露花坊', 'glass', 'lanternRoof', 'doublePlanter', 'doubleSail'],
  ['carpenter', '雙脊木作工坊', '正和木器', 'timber', 'unevenGables', 'offsetShutters', 'offsetGrille'],
  ['dance', '摺翼練舞場', '松華舞社', 'concrete', 'foldedWings', 'tripleMosaic', 'triplePortal'],
  ['bakery', '折腰屋頂麵包店', '老街麵包', 'brick', 'gambrel', 'doubleTrellis', 'singleSteps'],
  ['pharmacy', '高山牆藥房', '懷仁藥房', 'porcelain', 'raisedGable', 'singleShutters', 'doubleLightbox'],
  ['dryGoods', '截頂南北貨行', '振發商號', 'brick', 'lowCrown', 'tripleShutters', 'offsetArcade'],
  ['cycle', '弧棚單車店', '順風車行', 'tin', 'halfVault', 'doubleSunhood', 'tripleGrille'],
  ['pottery', '雙坡陶藝室', '山光陶坊', 'timber', 'splitSlope', 'offsetTrellis', 'singleSail'],
  ['produce', '連拱果菜行', '永春青果', 'tin', 'doubleVault', 'tripleSunhood', 'doubleArcade'],
  ['noodleWorks', '截脊製麵間', '吉興製麵', 'tin', 'clippedPeak', 'singleBriseSoleil', 'offsetSteps'],
  ['incense', '翹簷香舖', '福記香舖', 'timber', 'prayerEaves', 'tripleTrellis', 'tripleSail'],
  ['radio', '偏脊收音機行', '聲光電器', 'tile', 'peakAndShed', 'offsetSunhood', 'singleLightbox'],
  ['printshop', '採光印刷所', '文成印刷', 'concrete', 'valleyClerestory', 'doubleBriseSoleil', 'doubleGrille'],
  ['tailor', '三脊布莊', '錦華布莊', 'timber', 'tripleRidge', 'singleSunhood', 'offsetSail'],
  ['sweets', '浪簷糖果行', '春日糖舖', 'terrazzo', 'waveEave', 'doubleShutters', 'tripleLightbox'],
  ['library', '屋塔圖書室', '街坊圖書室', 'concrete', 'bookStacks', 'tripleOriel', 'singlePortal'],
  ['feedmill', '雙倉飼料行', '益源糧行', 'tin', 'siloPair', 'offsetBriseSoleil', 'doublePortal'],
  ['photo', '玻璃頂照相館', '旭光照相', 'glass', 'glassLantern', 'singleMosaic', 'offsetLightbox'],
  ['daycare', '合院托兒所', '樹下托兒所', 'tile', 'courtyardWings', 'triplePlanter', 'tripleSteps'],
  ['hostel', '角樓旅社', '松亭旅社', 'terrazzo', 'cornerLodge', 'offsetOriel', 'singleGrille'],
  ['puppets', '棚頂戲偶工坊', '春秋戲偶', 'timber', 'rooftopStage', 'doubleMosaic', 'doubleSteps'],
  ['watch', '角塔鐘錶行', '寶時鐘錶', 'porcelain', 'cornerBeacon', 'singleOriel', 'offsetPortal'],
  ['terraces', '排亭集合住宅', '景明公寓', 'tile', 'terraceRow', 'tripleTerrace', 'tripleArcade'],
  ['water', '水塔機房', '松隆水務所', 'concrete', 'waterworks', 'tripleBriseSoleil', 'singleGrille'],
  ['bindery', '後閣裝訂所', '合記裝訂', 'brick', 'readingLoft', 'singlePlanter', 'doubleArcade'],
  ['dorm', '雙梯間宿舍', '青禾學舍', 'tile', 'stairHeadPair', 'doubleTerrace', 'offsetSteps'],
  ['broadcast', '收訊塔電台', '街角廣播', 'glass', 'signalCabin', 'offsetMosaic', 'tripleLightbox'],
  ['dryingHouse', '雙棚曬場', '大地曬物', 'timber', 'dryingLofts', 'doubleOriel', 'singleSail'],
  ['terraceOffice', '階梯翼辦公樓', '景和大樓', 'glass', 'steppedWings', 'singleTerrace', 'doublePortal'],
  ['nursery', '頂樓園藝社', '四季園藝', 'porcelain', 'gardenRoom', 'offsetPlanter', 'offsetArcade'],
  ['liftFlats', '梯塔國宅', '安泰華廈', 'concrete', 'liftShaft', 'offsetTerrace', 'tripleGrille'],
];
