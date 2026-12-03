// Each lot specifies interchangeable geometry at four scales. The sign is a separate atlas tile.
const lot = (id, name, sign, form, facade, roof, equipment, floors, finish) => ({
  id,
  name,
  sign,
  form,
  facade,
  roof,
  equipment,
  floors,
  finish,
});

export const districts = {
  morning: [
    lot('soy-mill', '磨豆早餐鋪', '清晨豆漿', 'arcade', 'striped', 'tank', 'steamer', 2, 'mint'),
    lot('rice-mill', '碾米行', '永豐米行', 'deep', 'arch', 'pediment', 'sacks', 2, 'brick'),
    lot('bungalow', '庭院眷舍', '松竹小院', 'court', 'timber', 'hip', 'garden', 1, 'umber'),
    lot('tile-flat', '鐵窗公寓', '和平公寓', 'slab', 'grille', 'addition', 'laundry', 4, 'tile'),
    lot('grocery', '街角柑仔店', '瑞芳雜貨', 'corner', 'folding', 'shed', 'bottles', 2, 'ochre'),
    lot('courtyard-house', '紅磚合院', '紅磚人家', 'court', 'lattice', 'gable', 'urns', 1, 'brick'),
    lot('rice-noodles', '米粉湯攤屋', '古早米粉', 'terrace', 'striped', 'gable', 'noodles', 2, 'ochre'),
    lot('clinic', '社區診所', '安和診所', 'arcade', 'ribbon', 'parapet', 'cross', 3, 'mint'),
    lot('preschool', '巷尾幼兒園', '小禾幼園', 'pavilion', 'round', 'hip', 'play', 2, 'cream'),
    lot('barber', '雙座理髮廳', '光華理髮', 'deep', 'screen', 'step', 'barber', 2, 'tile'),
    lot('plant-house', '花圃溫室', '青田花圃', 'shed', 'glass', 'light', 'seedlings', 1, 'jade'),
    lot('laundrette', '自助洗衣間', '晴天洗衣', 'corner', 'ribbon', 'addition', 'washers', 2, 'cream'),
  ],
  rush: [
    lot('bank', '銀行分行', '城南儲蓄', 'civic', 'columns', 'parapet', 'atm', 5, 'stone'),
    lot('post', '街廓郵局', '南街郵局', 'civic', 'arch', 'step', 'post', 3, 'jade'),
    lot('hotel', '商務旅館', '華光旅店', 'tower', 'vertical', 'crown', 'valet', 8, 'stone'),
    lot('dept-store', '街角百貨', '新都百貨', 'corner', 'glass', 'sign', 'showcase', 5, 'cream'),
    lot('offices', '玻璃辦公樓', '信華商辦', 'tower', 'glass', 'mechanical', 'entry', 9, 'blue'),
    lot('station', '捷運入口亭', '和安車站', 'pavilion', 'vertical', 'vault', 'metro', 1, 'mint'),
    lot('bookshop', '獨立書店', '頁角書屋', 'terrace', 'timber', 'garden', 'books', 3, 'umber'),
    lot('pharmacy', '社區藥局', '康寧藥局', 'arcade', 'screen', 'tank', 'cross', 3, 'jade'),
    lot('electronics', '電子商場', '新光電料', 'split', 'fins', 'sign', 'electronics', 4, 'blue'),
    lot(
      'district-office',
      '區民服務處',
      '市民服務',
      'civic',
      'ribbon',
      'mechanical',
      'entry',
      4,
      'stone',
    ),
    lot('language-school', '外語補習班', '文山外語', 'slab', 'grille', 'sign', 'board', 5, 'tile'),
    lot('parking', '立體停車場', '公有停車', 'deck', 'open', 'solar', 'barrier', 5, 'blue'),
  ],
  night: [
    lot('temple', '街角宮廟', '平安宮', 'temple', 'columns', 'swallow', 'incense', 1, 'vermilion'),
    lot('duck', '烤鴨明爐', '桂香烤鴨', 'deep', 'folding', 'pediment', 'roast', 2, 'brick'),
    lot('herbal', '青草茶舖', '老街青草', 'deep', 'arch', 'pediment', 'urns', 2, 'jade'),
    lot('lantern', '燈籠工坊', '福來燈藝', 'arcade', 'timber', 'gable', 'lanterns', 2, 'vermilion'),
    lot('fish-market', '夜間魚市', '港口魚市', 'hall', 'open', 'vault', 'fish', 1, 'blue'),
    lot('cinema', '街頭戲院', '星光戲院', 'civic', 'vertical', 'sign', 'cinema', 3, 'vermilion'),
    lot('hotel-old', '老城旅社', '華美旅社', 'tower', 'round', 'step', 'valet', 5, 'ochre'),
    lot('cloth', '布料街屋', '錦源布行', 'arcade', 'arch', 'step', 'fabric', 3, 'brick'),
    lot('sweet', '豆花攤屋', '三喜豆花', 'pavilion', 'striped', 'shed', 'jars', 1, 'mint'),
    lot('arcade-games', '遊藝店', '金魚遊藝', 'corner', 'screen', 'sign', 'games', 2, 'blue'),
    lot('opera', '民間戲臺', '春風戲臺', 'hall', 'timber', 'swallow', 'stage', 1, 'vermilion'),
    lot('seafood', '生猛海產店', '漁港海鮮', 'terrace', 'folding', 'addition', 'tanks', 2, 'jade'),
  ],
  rain: [
    lot('tile-yard', '建材行', '宏泰磁磚', 'deep', 'shutter', 'shed', 'tiles', 2, 'ochre'),
    lot('car-repair', '汽車維修廠', '大順保修', 'garage', 'open', 'saw', 'lift', 1, 'blue'),
    lot('garage', '客運保養場', '公路車場', 'hall', 'shutter', 'vault', 'service', 2, 'jade'),
    lot('waterworks', '加壓站', '清水泵站', 'split', 'louver', 'mechanical', 'pipes', 2, 'tile'),
    lot('cold-store', '冷凍倉儲', '海港冷藏', 'shed', 'metal', 'light', 'compressor', 2, 'blue'),
    lot('hardware', '街角水電行', '立源水電', 'arcade', 'grille', 'tank', 'pipes', 3, 'cream'),
    lot('bus-station', '客運售票站', '大道客運', 'pavilion', 'ribbon', 'canopy', 'ticket', 2, 'mint'),
    lot('sports', '社區運動館', '健行體館', 'hall', 'glass', 'vault', 'entry', 3, 'jade'),
    lot('hospital', '地區醫院', '仁安醫院', 'tower', 'ribbon', 'mechanical', 'cross', 7, 'tile'),
    lot('fire', '消防分隊', '大道消防', 'garage', 'vertical', 'towerlet', 'service', 3, 'vermilion'),
    lot('depots', '貨運轉運站', '中台通運', 'deck', 'metal', 'solar', 'dock', 2, 'ochre'),
    lot('library', '閱覽分館', '溪岸書館', 'terrace', 'fins', 'garden', 'books', 4, 'stone'),
  ],
  hell: [
    lot('motor-shop', '機車改裝行', '金輪車業', 'garage', 'folding', 'addition', 'wheels', 2, 'blue'),
    lot('steel', '鐵工廠', '進興鐵工', 'shed', 'metal', 'saw', 'steel', 2, 'umber'),
    lot('recycle', '資源回收站', '綠源回收', 'court', 'metal', 'shed', 'bales', 1, 'jade'),
    lot('fuel', '加油服務站', '松山加油', 'pavilion', 'ribbon', 'canopy', 'fuel', 1, 'cream'),
    lot('furniture', '傢俱行', '樟木傢俱', 'split', 'timber', 'light', 'chairs', 3, 'umber'),
    lot('produce', '果菜集貨場', '南門果菜', 'hall', 'open', 'saw', 'produce', 1, 'ochre'),
    lot('power', '配電設施', '南區配電', 'civic', 'louver', 'parapet', 'coils', 2, 'stone'),
    lot('site', '工地辦公室', '工務中心', 'split', 'metal', 'solar', 'cones', 2, 'blue'),
    lot('tower-flats', '退縮高層住宅', '榕景新邨', 'tower', 'balcony', 'garden', 'garden', 8, 'tile'),
    lot('betel', '路邊檳榔亭', '青葉檳榔', 'pavilion', 'glass', 'sign', 'jars', 1, 'mint'),
    lot('temple-lane', '福德祠', '福德祠', 'temple', 'lattice', 'hip', 'incense', 1, 'brick'),
    lot('machine', '精密機械廠', '振昌機械', 'garage', 'louver', 'saw', 'compressor', 3, 'blue'),
  ],
};
export const buildings = Object.values(districts).flat();
// The interchange combines late-opening businesses, civic buildings and freight terminals.
const byId = new Map(buildings.map((building) => [building.id, building]));
districts.gridlock = [
  'station', 'parking', 'offices', 'bus-station', 'car-repair', 'language-school',
  'depots', 'hospital', 'fuel', 'tower-flats', 'seafood', 'motor-shop',
].map((id) => byId.get(id));
const signTiles = new Map(buildings.map((building, i) => [building.id, 60 + i]));
export const buildingSignTile = (plan) => signTiles.get(plan.id) ?? 0;

// Twelve guaranteed slots per district fit in the renderer's eight cached street sections.
// Intervening lots vary across adjoining sections, including the four established street modes.
export function buildingForLot(theme, section, side, ordinal) {
  const plans = districts[theme] || districts.night;
  section = ((section % 8) + 8) % 8;
  const bank = side > 0 ? 1 : 0;
  if (ordinal === 0) return plans[(section * 2 + bank) % plans.length];
  const slot = section * 13 + bank * 7 + ordinal * 5;
  if (slot % 5 === 0 || (ordinal + bank + section) % 4 === 0) return null;
  return plans[slot % plans.length];
}

export const finishes = {
  mint: ['#a3cbc0', '#477d78', '#fff1c4'],
  brick: ['#b9785c', '#793f3e', '#efc792'],
  umber: ['#9d876b', '#544e47', '#e3c395'],
  tile: ['#bec4bf', '#5c7777', '#e8d4b4'],
  ochre: ['#d2ac78', '#8b623f', '#ffdfa1'],
  cream: ['#dfcdb1', '#997575', '#ffc29b'],
  jade: ['#9fbfa9', '#416f66', '#b9efac'],
  stone: ['#bebdb6', '#656978', '#e3d7b6'],
  blue: ['#9aaeba', '#475b76', '#91dbed'],
  vermilion: ['#bf8775', '#873c4b', '#ffbb70'],
};
