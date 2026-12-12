// Exercise actual Three.js scene construction under Node without requiring a GPU.
// Canvas drawing and image decoding are intentionally left to the browser suite.
import * as THREE from 'three';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
export function fixture(width = 1280, height = 720) {
  const globals = { window: globalThis.window, document: globalThis.document, Image: globalThis.Image };
  const original = THREE.TextureLoader.prototype.load;
  const loaded = new Set();
  const gradient = () => ({ addColorStop() {} });
  function surface() {
    const context = new Proxy(
      {
        createLinearGradient: gradient,
        createRadialGradient: gradient,
        createImageData: (w, h) => ({ data: new Uint8Array(w * h * 4) }),
        getImageData: () => null,
      },
      { get: (o, key) => o[key] ?? (() => {}) },
    );
    return { width: 0, height: 0, getContext: () => context };
  }
  globalThis.window = { devicePixelRatio: 1 };
  globalThis.document = {
    baseURI: pathToFileURL(process.cwd() + '/public/').href,
    createElement: surface,
  };
  globalThis.Image = class {};
  THREE.TextureLoader.prototype.load = (src, callback) => {
    if (!existsSync(new URL(src))) throw Error('Missing asset ' + src);
    loaded.add(src);
    const tex = new THREE.Texture({ src });
    callback?.(tex);
    return tex;
  };
  const canvas = { clientWidth: width, clientHeight: height };
  const renderer = {
    canvas,
    loaded,
    passes: 0,
    shadowMap: {},
    capabilities: { getMaxAnisotropy: () => 8 },
    info: { render: {}, memory: {} },
    setPixelRatio() {},
    setSize() {},
    setRenderTarget(value) {
      this.target = value;
    },
    getDrawingBufferSize(v) {
      return v.set(canvas.clientWidth, canvas.clientHeight);
    },
    render(scene, camera) {
      this.passes++;
      if (!this.target) {
        this.scene = scene;
        this.camera = camera;
      }
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
    },
    dispose() {
      THREE.TextureLoader.prototype.load = original;
      Object.assign(globalThis, globals);
    },
  };
  return renderer;
}
