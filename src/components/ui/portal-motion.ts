const clamp = (x: number) => Math.max(0, Math.min(x, 1));

function ramp(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

// Locations in the paintings, independent of the viewport crop.
const focus = {
  portal: [0.703, 0.443],
  dusk: [0.802, 0.355],
  night: [0.79, 0.304],
};

// A plane at depth d projects at 1 / (1 - d). Limit the pan to the
// overhang that projection creates, including on very wide displays.
export function camera(travel: number, gate: boolean, aimX: number, aimY: number) {
  const depth = (gate ? 0.81 : 0.66) * ramp(0, 1, travel);
  const pan = ramp(0, 0.75, travel);
  const limit = (delta: number) => Math.min(depth / 2, Math.max(-depth / 2, delta));
  return {
    depth,
    dx: limit(-aimX * pan),
    dy: limit(-aimY * pan - 0.041 * Math.sin(Math.PI * pan)),
    opacity: 1 - ramp(0, 0.32, travel),
  };
}

export function mountPassage(root: HTMLElement) {
  root.dataset.running = "";
  const stage = root.querySelector<HTMLElement>(".passage-stage")!;
  const layer = root.querySelector<HTMLElement>(".landscape")!;
  const art = root.querySelector<HTMLElement>(".painting")!;
  const dust = root.querySelector("canvas")!;
  const ctx = dust.getContext("2d");
  const scene = root.dataset.scene as keyof typeof focus;
  const throughGate = scene === "portal";
  const motes = Array.from({ length: 115 }, () => ({
    x: Math.random() * 1.4 - 0.7,
    y: Math.random() * 1.4 - 0.7,
    z: 0.16 + Math.random() * 1.2,
    phase: Math.random() * 6.28,
  }));
  let width = 1, height = 1, distance = 1;
  let aimX = 0, aimY = 0, travel = 0, viewRatio = 1;
  let lastTravel = -1;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  let last = 0, seconds = 0, frame = 0;
  let visible = false;

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    distance = Math.max(width, height);
    stage.style.perspective = distance + "px";
    const [u, v] = focus[scene];
    aimX = (art.offsetLeft + art.offsetWidth * u) / width - 0.5;
    aimY = (art.offsetTop + art.offsetHeight * v) / height - 0.5;
    viewRatio = Math.max(width / art.offsetWidth, height / art.offsetHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    dust.width = Math.round(width * dpr);
    dust.height = Math.round(height * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastTravel = -1;
    scroll();
  }

  function scroll() {
    const bounds = root.getBoundingClientRect();
    travel = clamp(-bounds.top / Math.max(1, bounds.height - height));
  }

  function draw(now: number) {
    if (now - last < 1000 / 48 && lastTravel === travel) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    seconds += dt;
    last = now;
    x += (targetX - x) * (1 - Math.exp(-4 * dt));
    y += (targetY - y) * (1 - Math.exp(-4 * dt));

    // Pan to the subject, dip towards the water and move along the optical axis.
    // The distant valley sits behind the ring and grows more slowly as we approach.
    const view = camera(travel, throughGate, aimX, aimY);
    const depth = view.depth;
    const dx = width * view.dx + x * Math.min(7, width * 0.008);
    const dy = height * view.dy + y * Math.min(5, height * 0.008);
    layer.style.transform = `translate3d(${dx}px, ${dy}px, ${distance * depth}px) scale(1.018)`;

    if (travel !== lastTravel) {
      lastTravel = travel;
      if (throughGate) {
        const far = 0.68 * (1 - depth) / (1 - depth / 1.45);
        const cover = Math.min(0.65, viewRatio * (1 - depth) + 0.08);
        art.style.setProperty("--opening", String(ramp(0.34, 0.75, travel)));
        art.style.setProperty("--far-scale", String(Math.max(far, cover)));
      }
      stage.style.setProperty("--copy", String(view.opacity));
      stage.style.setProperty("--lift", -ramp(0, 0.4, travel) * 60 + "px");
      stage.style.setProperty("--bank", String(ramp(0, 0.55, travel)));
      stage.classList.toggle("is-inside", view.opacity === 0);
    }

    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = scene === "night" ? "#def5ff" : "#ffda86";
      for (const particle of motes) {
        const z = particle.z - depth;
        if (z < 0.065) continue;
        const flicker = Math.sin(seconds * 1.3 + particle.phase);
        const px = (particle.x * width + dx + x * 13 + 9 * flicker) / z;
        const py = (particle.y - seconds * 0.009 + 0.7) / 1.4;
        ctx.globalAlpha = (0.48 + 0.35 * flicker) * clamp((z - 0.065) * 4);
        ctx.beginPath();
        const drift = (py - Math.floor(py) - 0.5) * height * 1.4;
        ctx.arc(width / 2 + px, height / 2 + (drift + dy + y * 11) / z, 0.82 / z, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    frame = requestAnimationFrame(draw);
  }

  function pointer(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    targetX = 1 - event.clientX / width * 2;
    targetY = 1 - event.clientY / height * 2;
  }

  function reset() {
    targetX = targetY = 0;
  }

  function clear() {
    cancelAnimationFrame(frame);
    ctx?.clearRect(0, 0, width, height);
    lastTravel = -1;
    stage.classList.remove("is-inside");
    for (const prop of ["--copy", "--lift", "--bank", "perspective"]) stage.style.removeProperty(prop);
    layer.style.removeProperty("transform");
    art.style.removeProperty("--opening");
    art.style.removeProperty("--far-scale");
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    last = performance.now();
    scroll();
    frame = requestAnimationFrame(draw);
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const sizes = new ResizeObserver(resize);
  sizes.observe(stage);
  observer.observe(stage);
  resize();
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("scroll", scroll, { passive: true });
  stage.addEventListener("pointermove", pointer);
  stage.addEventListener("pointerleave", reset);
  return () => {
    delete root.dataset.running;
    observer.disconnect();
    sizes.disconnect();
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("scroll", scroll);
    stage.removeEventListener("pointermove", pointer);
    stage.removeEventListener("pointerleave", reset);
    clear();
  };
}
