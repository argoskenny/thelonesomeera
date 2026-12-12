// The standalone build supplies the same compressed assets as data URLs.
export const artUrl = (file) =>
  globalThis.__rideArt?.[file] ?? new URL('art/' + file, document.baseURI).href;
