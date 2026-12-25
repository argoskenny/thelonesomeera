// Only the final site build adds this map. Offline and focused builds use
// their original URLs and may install their own Three.js loading manager.
let paths;
export function sharedAsset(url) {
  const element = document.getElementById("tle-materials");
  if (!element) return url;
  paths ??= JSON.parse(element.textContent);
  const asset = new URL(url, document.baseURI);
  if (asset.origin !== location.origin || asset.search || asset.hash) return url;
  return paths[asset.pathname] ?? url;
}

export function useSharedMaterials(manager) {
  if (typeof document !== "undefined" && document.getElementById("tle-materials")) {
    manager.setURLModifier(sharedAsset);
  }
}
