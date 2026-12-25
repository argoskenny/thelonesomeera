// Reassemble flat Radiance pixels for the project's own Three.js HDRLoader.
// Its colour, half-float conversion, filtering and texture orientation stay intact.
export function unpackHDR(buffer) {
  const start = 2 + new DataView(buffer).getUint16(0, true);
  const planes = new Uint8Array(buffer, start);
  const pixels = planes.length / 4;
  if (!Number.isInteger(pixels) || !pixels) throw new Error("Invalid HDR planes");
  for (let i = 1; i < planes.length; i++) planes[i] += planes[i - 1];
  const flat = new Uint8Array(buffer.byteLength - 2);
  flat.set(new Uint8Array(buffer, 2, start - 2));
  for (let i = 0, j = start - 2; i < pixels; i++, j += 4) {
    const green = planes[pixels + i];
    flat[j] = planes[i] + green;
    flat[j + 1] = green;
    flat[j + 2] = planes[2 * pixels + i] + green;
    flat[j + 3] = planes[3 * pixels + i];
  }
  return flat;
}

export async function loadHDR(loader, url) {
  // Development, offline builds and older WebViews still use the original file.
  if (typeof __PACKED_HDR__ !== "undefined" && typeof DecompressionStream !== "undefined"
    && !loader.manager.resolveURL(url).startsWith("blob:")) {
    try {
      const response = await fetch(loader.manager.resolveURL(url + ".bin"));
      if (!response.ok || !response.body) throw new Error("Missing HDR archive");
      const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
      const bytes = unpackHDR(await new Response(stream).arrayBuffer());
      const blob = URL.createObjectURL(new Blob([bytes]));
      try {
        return await loader.loadAsync(blob);
      } finally {
        URL.revokeObjectURL(blob);
      }
    } catch {
      // Also handles an interrupted download or an older published asset set.
    }
  }
  return loader.loadAsync(url);
}
