const shapes = {
  play: '<path fill="currentColor" stroke="none" d="M5 2h3v2h3v2h3v2h3v3h-3v2h-3v2H8v2H5z"/>',
  sound: '<path d="M3 8h4l4-4v12l-4-4H3zM14 7q3 3 0 6m2-9q6 6 0 12"/>',
  mute: '<path d="M3 8h4l4-4v12l-4-4H3zM14 7l5 6m0-6-5 6"/>',
  expand: '<path d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5"/>',
  settings:
    '<path d="m8 2 4 0 .6 2.3 2.1 1.2 2.2-.7 2 3.4-1.7 1.6v2.3l1.5 1.4-2 3.4-2.1-.7-2.1 1.2L12 19H8l-.6-2.1-2.1-1.2-2.1.7-2-3.4 1.6-1.5V9.2L1.2 7.8l2-3.4 2.1.7 2.1-1.2z"/><circle cx="10" cy="10" r="2.7"/>',
  gamepad:
    '<path d="M5 5h10l2 2 2 7-1 2h-2l-3-3H7l-3 3H2l-1-2 2-7zM6 7v5M3.5 9.5h5m4.5-1h.1m2.4 2.5h.1"/>',
  pause: '<path fill="currentColor" stroke="none" d="M4 3h4v14H4zm8 0h4v14h-4z"/>',
  lock: '<path d="M4 9h12v9H4zM6.5 9V6a3.5 3.5 0 0 1 7 0v3m-3.5 3v3"/>',
  flag: '<path d="M4 18V3m0 1c4-4 8 3 12-1v8c-4 4-8-3-12 1"/>',
  left: '<path d="m13 4-6 6 6 6"/>',
  right: '<path d="m7 4 6 6-6 6"/>',
  close: '<path d="m4 4 12 12m0-12L4 16"/>',
  heart:
    '<path fill="currentColor" stroke="none" d="M1 4h2V2h5v2h4V2h5v2h2v7h-2v2h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3v-2H1z"/>',
  trophy: '<path d="M6 2h8v5c0 4-2 5-4 5s-4-1-4-5zm0 2H2v2q0 4 5 4m7-6h4v2q0 4-5 4m-3 2v4m-5 2h10"/>',
  route: '<path d="M3 16V8h6V4h8m-4-3 4 3-4 3"/>',
  check: '<path d="m3 10 4 4L17 4"/>',
};
export function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter">' +
    shapes[name] +
    '</svg>'
  );
}
export function applyIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
}

// Nine-row sign lettering, with raised enamel faces and a stepped cast shadow.
const glyphs = {
  H: ['110011', '110011', '110011', '111111', '111111', '110011', '110011', '110011', '110011'],
  E: ['111111', '111111', '110000', '111110', '111110', '110000', '110000', '111111', '111111'],
  L: ['110000', '110000', '110000', '110000', '110000', '110000', '110000', '111111', '111111'],
  R: ['111110', '111111', '110011', '110011', '111110', '111100', '110110', '110011', '110011'],
  I: ['1111', '1111', '0110', '0110', '0110', '0110', '0110', '1111', '1111'],
  D: ['111110', '111111', '110011', '110011', '110011', '110011', '110011', '111111', '111110'],
  2: ['0111110', '1111111', '1000011', '0000011', '0011110', '0111100', '1100000', '1111111', '1111111'],
};
export function drawTitle(canvas) {
  const cell = 5, depth = 5;
  const blocks = [];
  function line(word, x, y) {
    for (const ch of word) {
      const rows = glyphs[ch];
      rows.forEach((row, j) => [...row].forEach((bit, i) => {
        if (bit === '1') blocks.push({
          x: x + cell * i, y: y + cell * j,
          top: rows[j - 1]?.[i] !== '1',
          edge: row[i + 1] !== '1', gold: ch === '2',
        });
      }));
      x += cell * (rows[0].length + 1);
    }
    return x;
  }
  line('HELL', 0, 0);
  const tail = line('RIDER', 0, 54);
  const width = line('2', tail + 3, 54);
  canvas.width = width + depth;
  canvas.height = 54 + 9 * cell + depth + 1;
  const ctx = canvas.getContext('2d');
  for (let d = depth; d > 0; d--) {
    for (const block of blocks) {
      ctx.fillStyle = block.gold ? (d > 2 ? '#813d28' : '#a96536') : (d > 2 ? '#23463e' : '#538477');
      ctx.fillRect(block.x + d, block.y + d, cell, cell);
    }
  }
  for (const block of blocks) {
    ctx.fillStyle = block.gold ? '#f9aa40' : '#f5e5b6';
    ctx.fillRect(block.x, block.y, cell, cell);
    if (block.top) {
      ctx.fillStyle = block.gold ? '#ffdf80' : '#fff9db';
      ctx.fillRect(block.x, block.y, cell, 1);
    }
    if (block.edge) {
      ctx.fillStyle = block.gold ? '#e88935' : '#d6c798';
      ctx.fillRect(block.x + cell - 1, block.y + 1, 1, cell - 1);
    }
  }
}
