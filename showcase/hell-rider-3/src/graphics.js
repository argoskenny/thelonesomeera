const shapes = {
  play: '<path fill="currentColor" stroke="none" d="M4 1.5v17l14-8.5z"/>',
  pin: '<path d="M16.3 8.1c0 4.5-6.3 10.6-6.3 10.6S3.7 12.6 3.7 8.1a6.3 6.3 0 1 1 12.6 0z"/><circle cx="10" cy="8" r="2"/>',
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
    '<path fill="currentColor" stroke="none" d="M10 18.8C7 16.2.5 12 .5 6.9A5.15 5.15 0 0 1 10 4a5.15 5.15 0 0 1 9.5 2.9c0 5.1-6.5 9.3-9.5 11.9z"/>',
  trophy: '<path d="M6 2h8v5c0 4-2 5-4 5s-4-1-4-5zm0 2H2v2q0 4 5 4m7-6h4v2q0 4-5 4m-3 2v4m-5 2h10"/>',
  route: '<path d="M3 16V8h6V4h8m-4-3 4 3-4 3"/>',
  check: '<path d="m3 10 4 4L17 4"/>',
};
export function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    shapes[name] +
    '</svg>'
  );
}
export function applyIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
}

// Scuffed enamel and fine cuts in the logotype. Only generated once.
export function addWear() {
  const surface = document.createElement('canvas');
  surface.width = 1216;
  surface.height = 448;
  const pen = surface.getContext('2d');
  let seed = 711;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  pen.fillStyle = '#000';
  for (let i = 0; i < 9500; ++i) {
    const x = random() * 1216,
      y = random() * 448;
    pen.globalAlpha = random() * 0.85;
    const length = random() ** 6;
    pen.fillRect(x, y, 1 + 5 * length, 1 + length * 2);
    if (i % 32 === 0) {
      pen.fillRect(x, y, 5 + length * 83, 0.8);
      pen.fillRect(x - 10, y + 2, length * 36, 1.4);
    }
  }
  document.querySelector('#grit').setAttribute('href', surface.toDataURL());
}
