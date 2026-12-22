// All three plates share the same photographic registration. The camera aims
// at the centre of the lit opening, independent of the viewport's aspect ratio.
const gate = { width: 0.174, height: 0.615 };

function ease(start: number, end: number, position: number) {
  const t = Math.max(0, Math.min(1, (position - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function runPortal(root: HTMLElement, home: boolean) {
  const stage = root.querySelector<HTMLElement>(".portal__stage")!;
  const plane = root.querySelector<HTMLElement>(".portal__plane")!;
  const content = root.querySelector<HTMLElement>(".portal__content")!;
  const beyond = root.querySelector<HTMLElement>(".portal__beyond");
  const projects = home ? document.getElementById("playgrounds") : null;
  const canvas = root.querySelector("canvas")!;
  const context = canvas.getContext("2d");
  const embers = Array.from({ length: 170 }, () => ({
    x: Math.random() * 2.8 - 1.7,
    y: Math.random() * 2 - 1,
    z: Math.random() * 1.6 + 0.06,
    phase: Math.random() * 6.28,
    speed: 0.008 + Math.random() * 0.016,
  }));

  let width = 0, height = 0, startX = 0, startY = 0;
  let openingW = 0, openingH = 0, rightEdge = 0;
  let frame = 0, last = 0, elapsed = 0, position = 0, target = 0;
  let mx = 0, my = 0, x = 0, y = 0;
  let visible = false;
  let fly = false;
  let resized = true;

  function scroll() {
    const top = root.getBoundingClientRect().top;
    target = Math.min(1, Math.max(0, -top / height));
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function resize() {
    resized = true;
    width = stage.clientWidth;
    height = stage.clientHeight;
    startX = plane.offsetLeft;
    startY = plane.offsetTop;
    openingW = plane.offsetWidth * gate.width;
    openingH = plane.offsetHeight * gate.height;
    rightEdge = plane.offsetWidth * (1 - 0.734);
    fly = home && getComputedStyle(stage).position === "sticky";
    if (!fly) {
      for (const element of [stage, content, beyond]) element?.removeAttribute("style");
      stage.removeAttribute("data-through");
      content.inert = false;
    }
    const dpr = Math.min(devicePixelRatio, 1.5);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    context?.setTransform(dpr, 0, 0, dpr, 0, 0);
    scroll();
  }

  function pointer(event: PointerEvent) {
    if (!visible || event.pointerType !== "mouse") return;
    mx = event.clientX / width - 0.5;
    my = event.clientY / height - 0.5;
  }

  function center() {
    mx = my = 0;
  }

  // Native Tab scrolling can stop with a focused project still behind the stage.
  function revealProjects() {
    if (fly && target < 1) projects?.scrollIntoView({ behavior: "instant" });
  }

  function approach(value: number, goal: number, rate: number) {
    const next = value + (goal - value) * rate;
    return Math.abs(goal - next) < 0.001 ? goal : next;
  }

  function draw(now: number) {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    const follow = 1 - Math.exp(-dt * 12);
    last = now;
    elapsed += dt;
    const previousX = x, previousY = y;
    x = approach(x, mx, follow);
    y = approach(y, my, follow);
    const previous = position;
    position = target === 1 ? 1 : approach(position, target, follow);
    const t = fly ? position : 0;

    // Move from the original off-centre framing to the vanishing point.
    // The near frame reaches the camera before the image behind it.
    const aim = ease(0, 0.68, t);
    const cx = startX + (width / 2 - startX) * aim - x * 16 * (1 - aim);
    const cy = startY + (height / 2 - startY) * aim - y * 12 * (1 - aim);
    if (resized || position !== previous || x !== previousX || y !== previousY) {
      const zoom = Math.max(width / openingW, height / openingH);
      const scale = fly
        ? Math.max(1.022 + (zoom - 1) * Math.pow(t / 0.83, 2.55), (width - cx) / rightEdge)
        : 1.025 + position * 0.13;
      plane.style.visibility = t > 0.84 ? "hidden" : "";
      plane.style.transform = `translate3d(${cx - startX}px,${cy - startY}px,0) scale(${scale})`;

      if (beyond && fly) {
        const halfW = openingW * scale / 2;
        const halfH = openingH * scale / 2;
        beyond.style.clipPath = `inset(${cy - halfH}px ${width - cx - halfW}px ${height - cy - halfH}px ${cx - halfW}px)`;
        beyond.style.opacity = String(ease(0.33, 0.68, t));
        beyond.style.setProperty("--distance", String(1.12 + (t - 0.6) * 0.3));
        stage.style.opacity = String(1 - ease(0.81, 1, t));
        stage.toggleAttribute("data-through", t >= 0.96);
        content.style.opacity = String(1 - ease(0, 0.31, t));
        content.style.transform = `translate3d(0,${-t * height * 0.35}px,0)`;
        content.inert = t > 0.3;
      }
      resized = false;
    }
    if (t === 1) return;
    if (context) {
      context.clearRect(0, 0, width, height);
      context.lineCap = "round";
      const velocity = fly ? position - previous : 0;
      const count = width < 720 ? 85 : embers.length;
      for (let i = 0; i < count; i++) {
        const mote = embers[i];
        const depth = mote.z - 0.85 * t;
        if (depth < 0.04) continue;
        const wind = Math.sin(elapsed * 0.8 + mote.phase);
        const dx = (mote.x + wind * 0.013) * width - x * 30;
        const dy = (((mote.y + 2 - (elapsed * mote.speed) % 2) % 2) - 1) * height - y * 28;
        const px = cx + dx / depth;
        const py = cy + dy / depth;
        if (px < 0 || py < 0 || px > width || py > height) continue;
        // Project the previous position too, for short light trails while travelling.
        const oldDepth = Math.max(0.04, depth + velocity * 0.65);
        context.strokeStyle = i % 5 ? "#ff5b23" : "#ffdcac";
        context.lineWidth = Math.min(3, 1.4 / depth);
        context.globalAlpha = (0.58 + wind * 0.36) * Math.min(1, 0.9 / depth);
        context.beginPath();
        context.moveTo(px, py);
        context.lineTo(cx + dx / oldDepth + wind, cy + dy / oldDepth + 1);
        context.stroke();
      }
    }
    frame = requestAnimationFrame(draw);
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    stage.toggleAttribute("data-visible", visible);
    if (visible) scroll();
  });
  const observer = new ResizeObserver(resize);
  resize();
  position = target;
  intersection.observe(stage);
  observer.observe(stage);
  observer.observe(plane);
  projects?.addEventListener("focusin", revealProjects);
  window.addEventListener("pointermove", pointer, { passive: true });
  window.addEventListener("pointerout", center);
  window.addEventListener("scroll", scroll, { passive: true });
  document.addEventListener("visibilitychange", scroll);

  return () => {
    intersection.disconnect();
    observer.disconnect();
    projects?.removeEventListener("focusin", revealProjects);
    stage.removeAttribute("data-through");
    stage.removeAttribute("data-visible");
    window.removeEventListener("pointermove", pointer);
    window.removeEventListener("pointerout", center);
    window.removeEventListener("scroll", scroll);
    document.removeEventListener("visibilitychange", scroll);
    cancelAnimationFrame(frame);
    context?.clearRect(0, 0, width, height);
    for (const element of [plane, stage, content, beyond]) element?.removeAttribute("style");
    content.inert = false;
  };
}
