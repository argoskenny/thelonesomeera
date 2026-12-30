// Directory names shared by dependency installation and standalone builds.
export const projects = [
  "the-bill-is-mine",
  "linfini",
  "velora",
  "taiwan-railway",
  "red-envelope",
  "taipei-bus",
  "ximending-busker",
  "sonic-river",
  "trash-dash",
  "qingtian-lane",
  "taiwan-demolition",
  "magpie-guard",
  "steamrunner",
  "monsoon-run",
  "taipei-titans",
  "neon-deity",
  "weight-of-silence",
  "iron-pour",
  "mistwood",
  "ashfall",
  "hell-rider-3",
  "hell-rider-2",
  "hell-rider-taipei",
  "rongan-after-rain",
  "course-of-empire",
  "suprise-demo",
  "easylog",
  "androidtest",
  "cod2",
  "room",
  "untamed",
  "pulsesync",
  "colorful_kart",
  "mini_fantasy",
  "taiwan_night_market",
];

// These projects publish from dist through sync-static-apps instead of writing directly.
export const distProjects = new Set([
  "cod2", "colorful_kart", "mini_fantasy", "pulsesync", "room",
  "suprise-demo", "taiwan_night_market", "untamed",
]);

export const checks = {
  lint: ["pulsesync", "course-of-empire"],
  typecheck: ["colorful_kart", "mini_fantasy", "pulsesync", "room", "taiwan_night_market", "untamed", "easylog", "linfini", "velora"],
  test: [
    "the-bill-is-mine",
    "red-envelope",
    "velora",
    "taiwan-railway",
    "taipei-bus", "ximending-busker", "sonic-river",
    "hell-rider-taipei", "taiwan_night_market", "taiwan-demolition", "trash-dash",
    "monsoon-run", "taipei-titans", "iron-pour", "ashfall", "hell-rider-3", "hell-rider-2",
    "rongan-after-rain", "colorful_kart", "mini_fantasy", "pulsesync", "room", "bpd", "untamed",
  ],
};
