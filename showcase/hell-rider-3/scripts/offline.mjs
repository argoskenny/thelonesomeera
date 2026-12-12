// Package a file://-safe release. No CDN, module fetches, server or network permission needed.
import { build } from 'vite';
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';

const result = await build({
  configFile: false,
  base: './',
  build: {
    write: false,
    assetsInlineLimit: Infinity,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true, format: 'iife' } },
  },
});
const chunk = (ext) => result.output.find((r) => r.fileName.endsWith(ext));
const images = {};
for (const file of await readdir('public/art')) {
  if (file.endsWith('.webp'))
    images[file] = 'data:image/webp;base64,' + (await readFile('public/art/' + file)).toString('base64');
}
const url = (file) => 'data:image/svg+xml;base64,' + Buffer.from(file).toString('base64');
const svg = url(await readFile('public/helmet.svg'));
const css = chunk('.css')
  .source.toString()
  .replaceAll(/(?:\.\.\/|\.\/|\/)art\/cover.webp/g, images['cover.webp']);
const license = await readFile('public/three-license.txt', 'utf8');
const js = chunk('.js').code.replace(/<\/script/gi, '<\\/script');
const html = chunk('.html')
  .source.toString()
  .replaceAll('./helmet.svg', svg)
  .replace(/<link[^>]+rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(/<script[^>]+src=[^>]*><\/script>/, '')
  .replace(
    '</body>',
    () =>
      '<!--\n' +
      license +
      '\n-->\n<script>globalThis.__rideArt=' +
      JSON.stringify(images) +
      ';\n' +
      js +
      '\n</script></body>',
  );
await mkdir('release', { recursive: true });
await writeFile('release/Hell-Rider-3.html', html);
console.log('Standalone game:', Math.round(Buffer.byteLength(html) / 1024) + ' KiB');
