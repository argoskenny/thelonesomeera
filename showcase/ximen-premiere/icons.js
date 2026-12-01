const paths = {
  reel: '<circle cx="10.6" cy="10.5" r="8.2"/><circle cx="10.6" cy="10.5" r=".9"/><circle cx="10.5" cy="5.8" r="1.4"/><circle cx="15" cy="9" r="1.4"/><circle cx="13.3" cy="14.2" r="1.4"/><circle cx="7.8" cy="14.2" r="1.4"/><circle cx="6.2" cy="9" r="1.4"/><path d="M11 18.7c3.6.1 4 3.9 8.5 2.6l2-.9"/>',
  sound: '<path d="m3 9 4 0 5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="m3 9 4 0 5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.1 2.1c-1 .7-1.6 1.2-1.6 2.6m0 3h.01"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  ticket: '<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2"/>',
  clap: '<path d="M3 11h18v10H3zM3 11 2 6l18-4 1 5zM7 5l3 4m3-5 3 4"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  map: '<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
  dusk: '<path d="M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 4v3M4 9l2 2m14-2-2 2"/>',
  night: '<path d="M20 16.5A9 9 0 0 1 8 4a9 9 0 1 0 12 12.5Z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  focus: '<path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="3"/>',
  route:
    '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h7a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h7"/>',
  play: '<path fill="currentColor" stroke="none" d="m6 3 15 9-15 9z"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx=".5"/><path d="M7 3v18m10-18v18M3 8h4m-4 8h4m10-8h4m-4 8h4M7 12h10"/>',
  star: '<path d="m12 2 1.9 7.6L22 12l-8.1 2.2L12 22l-2.2-7.8L2 12l7.8-2.4z"/>',
};
export const icon = (id, size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths[id] || ''}</svg>`;
