import { LoadingManager, TextureLoader, SRGBColorSpace } from 'three';
import { artUrl } from './art-url.js';

// Wait for the first block's actual image loads before starting the countdown.
// The same texture instances go straight to the renderer, without a second decode.
const manager = new LoadingManager();
const loader = new TextureLoader(manager);
let ready = Promise.resolve(),
  finish,
  failed;
manager.onStart = () => {
  failed = false;
  ready = new Promise((resolve) => {
    finish = resolve;
  });
};
manager.onError = () => {
  failed = true;
};
manager.onLoad = () => finish(!failed);
export function loadPhoto(name, onLoad) {
  const texture = loader.load(artUrl(name + '.webp'), onLoad);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
export const photosReady = () => ready;
