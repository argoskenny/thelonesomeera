// The upper six rows hold 12 blank sign faces. Below them are eight hand-lettered blade signs.
const sheetURL = new URL('./art/taiwan-shop-signs.webp', import.meta.url);
let sheetRequest;
export function loadShopSigns() {
  if (!sheetRequest) {
    const img = new Image();
    img.src = sheetURL.href;
    sheetRequest = img
      .decode()
      .then(() => img)
      .catch(() => {
        sheetRequest = undefined;
        return null;
      });
  }
  return sheetRequest;
}

const styles = [
  ['#fff2ce', 'serif'],
  ['#ffe097', 'serif'],
  ['#145941', 'sans-serif'],
  ['#fff3b8', 'sans-serif'],
  ['#ffdf95', 'serif'],
  ['#173f7b', 'sans-serif'],
  ['#ffe2f4', 'sans-serif'],
  ['#13396d', 'serif'],
  ['#8a221d', 'serif'],
  ['#fff8d9', 'sans-serif'],
  ['#ffda82', 'serif'],
  ['#882325', 'sans-serif'],
];
// Pictograms on the landscape boards are replaced with a plain frame on smaller upright signs.
const uprightFaces = [8, 9, 7, 5, 4, 5, 4, 7, 8, 9, 10, 11];
const shopFaces = [0, 8, 1, 5, 6, 7, 3, 2, 7, 0, 8, 3, 6, 5, 9, 11];
const buildingFaces = [
  'soy-mill rice-noodles duck sweet',
  'herbal plant-house',
  'clinic pharmacy hospital',
  'car-repair hardware motor-shop machine',
  'temple temple-lane bank opera',
  'electronics offices parking cold-store depots station',
  'cinema arcade-games hotel-old seafood betel',
  'barber laundrette language-school sports library',
  'grocery preschool tile-yard fire',
  'post produce recycle fuel',
  'rice-mill bungalow courtyard-house bookshop furniture',
  'steel site lantern fish-market',
];
const faceByBuilding = new Map(
  buildingFaces.flatMap((ids, face) => ids.split(' ').map((id) => [id, face])),
);
const finishFaces = {
  mint: 7,
  brick: 4,
  umber: 10,
  tile: 5,
  ochre: 11,
  cream: 8,
  jade: 9,
  stone: 5,
  blue: 5,
  vermilion: 4,
};

function drawFace(b, img, face, w, h) {
  b.drawImage(img, (face % 2) * 384, Math.floor(face / 2) * 96, 384, 96, 0, 0, w, h);
}
function lettering(b, text, face, size, x, y, maxWidth) {
  const [ink, family] = styles[face];
  const fonts =
    family === 'serif'
      ? '"Songti TC","Noto Serif CJK TC",serif'
      : '"PingFang TC","Microsoft JhengHei",sans-serif';
  b.font = 'bold ' + size + 'px ' + fonts;
  b.fillStyle = ink;
  b.textAlign = 'center';
  b.textBaseline = 'middle';
  b.fillText(text, x, y, maxWidth);
}
function horizontal(b, img, face, name, w, h) {
  drawFace(b, img, face, w, h);
  const inset = face < 4 || face === 6 ? 0.23 : 0.07;
  const available = w * (0.94 - inset);
  lettering(b, name, face, Math.round(h * 0.76), w * inset + available / 2, h * 0.5, available);
}
export function paintShopSigns(img, tile, shops, signTile, buildings, buildingTile) {
  shops.forEach(([name, short], index) => {
    const face = shopFaces[index];
    tile(signTile(index, 1), 260, 55, (b, w, h) => horizontal(b, img, face, name, w, h));
    tile(signTile(index, 0), 54, 190, (b, w, h) => {
      if (index < 8) {
        b.drawImage(img, index * 96, 576, 96, 384, 0, 0, w, h);
        return;
      }
      // Use unillustrated frames for upright type so pictograms never rotate sideways.
      const frame = uprightFaces[face];
      b.save();
      b.translate(w, 0);
      b.rotate(Math.PI / 2);
      drawFace(b, img, frame, h, w);
      b.restore();
      [...name].forEach((char, i) => lettering(b, char, frame, 38, w / 2, 30 + i * 43, w * 0.8));
    });
    tile(signTile(index, 2), 78, 93, (b, w, h) => {
      const frame = uprightFaces[face];
      drawFace(b, img, frame, w, h);
      [...short].forEach((char, i) => lettering(b, char, frame, 34, w / 2, 27 + i * 36, w * 0.75));
    });
  });
  for (const plan of buildings) {
    const face = faceByBuilding.get(plan.id) ?? finishFaces[plan.finish];
    tile(buildingTile(plan), 156, 48, (b, w, h) => horizontal(b, img, face, plan.sign, w, h));
  }
}
