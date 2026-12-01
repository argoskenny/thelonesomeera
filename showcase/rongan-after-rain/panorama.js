// Sample the spherical photograph with a rectilinear camera ray for each screen pixel.
// This viewer has no dependency on the walkable city or its rendering context.
const vertexSource = `
  attribute vec2 position;
  varying vec2 screenPosition;
  void main() {
    screenPosition = position;
    gl_Position = vec4(position, 0.0, 1.0);
  }`;

const fragmentSource = `
  precision highp float;
  varying vec2 screenPosition;
  uniform vec2 viewport;
  uniform vec2 angles;
  uniform sampler2D photo;
  const float PI = 3.14159265359;
  void main() {
    float sy = sin(angles.x), cy = cos(angles.x);
    float sp = sin(angles.y), cp = cos(angles.y);
    vec3 forward = vec3(sy * cp, sp, cy * cp);
    vec3 right = vec3(cy, 0.0, -sy);
    vec3 up = vec3(-sy * sp, cp, -cy * sp);
    vec3 ray = normalize(forward + 0.69 * (right * screenPosition.x * viewport.x / viewport.y + up * screenPosition.y));
    vec2 uv = vec2(0.5 + atan(ray.x, ray.z) / (2.0 * PI), 0.5 + asin(clamp(ray.y, -1.0, 1.0)) / PI);
    gl_FragColor = texture2D(photo, uv);
  }`;

function makeProjector(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const viewport = gl.getUniformLocation(program, 'viewport');
  const angles = gl.getUniformLocation(program, 'angles');
  let texture;
  return {
    clear() {
      if (texture) gl.deleteTexture(texture);
      texture = null;
    },
    upload(image) {
      this.clear();
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      return gl.getError() === gl.NO_ERROR;
    },
    draw(yaw, pitch) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(viewport, canvas.width, canvas.height);
      gl.uniform2f(angles, yaw, pitch);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

export function createPanorama(container) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  container.append(canvas);
  container.tabIndex = 0;
  let projector;
  let active = false, projected = false, sequence = 0, frame = 0;
  let yaw = 0, pitch = 0, drag = null, photo = null;
  const pi = Math.PI;

  function render() {
    frame = 0;
    if (!active || !photo) return;
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    canvas.hidden = !projected;
    canvas.style.display = projected ? 'block' : 'none';
    if (projected) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      const w = Math.round(width * dpr), h = Math.round(height * dpr);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      projector.draw(yaw, pitch);
    } else {
      const stripHeight = Math.max(height * 2.15, width / 2);
      const stripWidth = stripHeight * photo.naturalWidth / photo.naturalHeight;
      const x = (width - stripWidth) * .5 - yaw * stripWidth / (2 * pi);
      const y = Math.min(0, Math.max(height - stripHeight, (height - stripHeight) * .5 + pitch * stripHeight / pi));
      container.style.backgroundSize = stripWidth + 'px ' + stripHeight + 'px';
      container.style.backgroundPosition = x + 'px ' + y + 'px';
    }
  }
  function invalidate() {
    if (active && !frame) frame = requestAnimationFrame(render);
  }
  function rotate(horizontal, vertical) {
    yaw = ((yaw + horizontal) % (pi * 2) + pi * 2) % (pi * 2);
    pitch = Math.min(pi * .47, Math.max(-pi * .47, pitch + vertical));
    invalidate();
  }
  function applyPhotograph() {
    projected = Boolean(projector?.upload(photo));
    container.style.backgroundImage = projected ? '' : 'url(' + JSON.stringify(photo.src) + ')';
    container.style.backgroundRepeat = 'repeat-x';
    render();
  }
  new ResizeObserver(invalidate).observe(container);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    projector = null;
    if (photo) applyPhotograph();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    projector = makeProjector(canvas);
    if (photo) applyPhotograph();
  });
  container.addEventListener('pointerdown', event => {
    if (!active || drag || event.button !== 0) return;
    container.focus({ preventScroll: true });
    container.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  container.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const speed = 1.45 / Math.max(280, container.clientHeight);
    rotate((drag.x - event.clientX) * speed, (event.clientY - drag.y) * speed);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  container.addEventListener('lostpointercapture', () => { drag = null; });
  window.addEventListener('keydown', event => {
    if (!active || document.querySelector('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.shiftKey ? .13 : .055;
    const vector = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
    if (vector) {
      event.preventDefault();
      rotate(...vector);
    }
  });

  return {
    async show(url) {
      const version = ++sequence;
      active = true;
      container.hidden = false;
      const image = new Image();
      image.decoding = 'async';
      image.src = url;
      try {
        await image.decode();
      } catch (error) {
        if (version === sequence) throw error;
        return;
      }
      if (version !== sequence) return;
      if (projector === undefined) projector = makeProjector(canvas);
      photo = image;
      yaw = 0;
      pitch = 0;
      applyPhotograph();
    },
    hide() {
      ++sequence;
      active = false;
      if (drag && container.hasPointerCapture(drag.id)) container.releasePointerCapture(drag.id);
      drag = null;
      cancelAnimationFrame(frame);
      frame = 0;
      projector?.clear();
      photo = null;
      container.style.backgroundImage = '';
      container.hidden = true;
    },
  };
}
