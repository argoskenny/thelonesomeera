const paths = {
  play: '<path fill="currentColor" stroke="none" d="M5 3.8a1.3 1.3 0 0 1 2-1L21 11a1.2 1.2 0 0 1 0 2L7 21.2a1.3 1.3 0 0 1-2-1Z"/>',
  cup: '<path d="M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v6m-5 0h10"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
  book: '<path d="M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1v15"/>',
  sound: '<path d="M11 3v18l-6-5H2V8h3Zm4 5q4 4 0 8m3-11q7 7 0 14"/>',
  muted: '<path d="M11 3v18l-6-5H2V8h3Zm5 6 6 6m0-6-6 6"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
  pause: '<path stroke-width="4.5" stroke-linecap="butt" d="M8 4v16m8 0V4"/>',
  clock: '<circle cx="12" cy="13" r="8.7"/><path d="M12 8v5l3 2M10 1h4m5 5 1.5-1.5"/>',
  drop: '<path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13ZM9 15q0 2 2 3"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  check: '<path d="m4 13 5 5L20 6"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  target: '<circle cx="12" cy="12" r="8"/><path d="M1 12h6m10 0h6M12 1v6m0 10v6"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2 7M4 5v6h6"/>',
  home: '<path d="m2 11 10-9 10 9m-17-2v12h5v-7h4v7h5V9"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
}
export function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}
