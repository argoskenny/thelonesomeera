// Shared by standalone pages with independent CSS and input handlers.
(() => {
  if (window.top !== window || document.querySelector("tle-home")) return;

  const host = document.createElement("tle-home");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host {
        all: initial;
        position: fixed;
        z-index: 2147483647;
        pointer-events: auto;
      }
      a {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 0 12px;
        height: 34px;
        border: 1px solid #ffffff52;
        border-radius: 100px;
        background: #101317dd;
        color: white;
        box-shadow: 0 2px 8px #0003;
        font: 600 13px/1 system-ui, sans-serif;
        text-decoration: none;
        white-space: nowrap;
      }
      a:hover, a:focus-visible { background: #fff; color: #141414; }
      a:focus-visible { outline: 3px solid #e5aa4d; }
    </style>
    <a href="https://www.thelonesomeera.com/" aria-label="回首頁 The Lonesome Era">
      <span aria-hidden="true">←</span> 回首頁
    </a>`;
  document.body.append(host);

  // Leave existing menu, sound and fullscreen buttons accessible.
  function place() {
    const controls = [...document.querySelectorAll("a, button, input, select, textarea, [role=button]")]
      .map(element => element.getBoundingClientRect())
      .filter(rect => rect.width && rect.height);
    for (const [y, x] of [["bottom", "left"], ["bottom", "right"], ["top", "left"], ["top", "right"]]) {
      host.style.inset = "auto";
      for (const edge of [x, y]) {
        host.style[edge] = "calc(12px + env(safe-area-inset-" + edge + ", 0px))";
      }
      const box = host.getBoundingClientRect();
      if (!controls.some(r => r.left < box.right && r.right > box.left &&
        r.top < box.bottom && r.bottom > box.top)) break;
    }
  }

  const controller = new AbortController();
  const options = { signal: controller.signal, capture: true };
  function dismiss(event) {
    if (event.target === host) return;
    if (event.type === "keydown" && !["Enter", " ", "w", "ArrowUp"].includes(event.key)) return;
    controller.abort();
    host.remove();
  }
  place();
  window.addEventListener("resize", place, options);
  window.addEventListener("load", place, options);
  window.addEventListener("pointerdown", dismiss, options);
  window.addEventListener("keydown", dismiss, options);
  for (const type of ["pointerdown", "touchstart", "mousedown", "keydown", "click"]) {
    host.addEventListener(type, event => event.stopPropagation());
  }
})();
