// Keep each link inside the demo's own navigation or title screen where possible.
// Canvas-only scenes use a designated HUD position and leave on first interaction.
(() => {
  if (window.top !== window || document.querySelector("tle-home")) return;

  const route = location.pathname.replace(/^\/showcase\/|^\//, "")
    .replace(/(?:\/index)?\.html$|\/$/, "");
  const [project, scene] = route.split("/");
  const dock = (selector, css, label, prepend = false) => ({ selector, css, label, prepend });
  const overlay = (position, css, label) => ({ position, css, label });
  const topLeft = "top left";
  const topRight = "top right";
  const bottomLeft = "bottom left";
  const bottomRight = "bottom right";

  const layouts = {
    selfiecat: dock("header nav", "color:#146656;background:#fff5d9;border:1px solid #d8c49d;border-radius:18px;font-weight:700", "🐾 回首頁"),
    "ai-chatroom": dock(".chat-header-row", "color:#ffb345;border-left:3px solid;background:#241f1b;letter-spacing:1px", "‹ 回首頁"),
    "ai-chatroom/v2": dock("h1", "color:inherit;font:600 13px monospace;text-decoration:underline", "← 回首頁"),
    "ai-chatroom/v3": dock(".header-line1", "color:#ffc068;border:1px dashed #ba8647;font-family:monospace", "[ 回首頁 ]"),
    "ailecture/prompt": dock(".header", "background:#fff;color:#343a40;border-radius:4px", "← 回首頁"),
    "androidtest/bridge-test": dock(".container", "color:#0064c8;font-weight:600", "‹ 回首頁", true),
    androidtest: dock(".card", "color:#1767b5;border-bottom:1px solid #d7e3ed", "← 回首頁", true),

    ashfall: dock("#home nav", "color:#ffbe68;background:#161615cc;border-left:3px solid #ee9133;font-weight:800;letter-spacing:2px;justify-self:start", "‹‹ 回首頁"),
    bpd: overlay(topLeft, "color:#f8deaa;border:1px double #af9665;background:#0d1923;font-family:serif", "◇ 回首頁"),
    "callofduty/codex53": dock(".panel", "color:#bbddff;border-left:2px solid #7090ad;font-family:monospace", "‹ 回首頁"),
    "callofduty/gemini3": overlay(bottomRight, "color:#61ff42;background:#030903;border:1px solid;font-family:monospace", "> 回首頁_"),
    "callofduty/opus46": overlay(topLeft, "color:#fff1e8;letter-spacing:3px;border-bottom:1px solid #e8a17c", "← 回首頁"),
    cod2: dock(".card", "color:#dae7ed;border-top:1px solid #ffffff42;letter-spacing:1px", "↖ 回首頁"),
    colorful_kart: overlay(topRight, "background:#ffdc38;color:#18274c;font-weight:900;border:2px solid white;border-radius:8px;box-shadow:0 3px #1d3f78;transform:skew(-7deg)", "« 回首頁"),
    "course-of-empire": dock("body", "font:italic 14px Georgia,serif;color:#f1e3c8;letter-spacing:1px;text-shadow:0 1px 4px #21170e", "← 回首頁"),
    easylog: dock("nav", "color:#fff;background:#10417455;border:1px solid #ffffff85;border-radius:8px;backdrop-filter:blur(8px);font-weight:500", "↖ 回首頁"),
    "hell-rider-2": dock(".system-tools", "color:#ffe5a5;background:#1d382f;border:1px solid #bc9d60;box-shadow:inset 0 -3px #10251c;font:bold 12px monospace", "◀ 回首頁", true),
    "hell-rider-3": dock(".system-tools", "color:#fff;background:#141617d9;border-left:4px solid #ff5617;font-weight:900;transform:skew(-8deg);letter-spacing:1px", "← 回首頁", true),
    "hell-rider-taipei": dock(".hr-tools", "background:#14171bc9;color:#ffeade;border-bottom:2px solid #ff782b;font-weight:800;font-style:italic", "‹ 回首頁", true),
    hellrider: overlay(topLeft, "background:#20183e;color:#ffdb7b;box-shadow:3px 3px #e34389,-2px -2px #57d5ff;font:bold 13px monospace", "◀ 回首頁"),
    "mini-minecraft": dock("#ui", "background:#4d623a;color:white;border:2px outset #aec996;text-shadow:1px 2px #222;font-family:monospace", "◀ 回首頁"),
    mini_fantasy: dock(".intro-content", "background:#fff1be;color:#664018;border-radius:14px;border:2px solid #925e32;box-shadow:0 3px #64442b;font-weight:800", "✦ 回首頁"),
    mma: dock(".topbar", "color:#f2d9ac;border-inline:1px solid #927c54;font:14px Georgia,serif;letter-spacing:2px", "✧ 回首頁"),
    pulsesync: dock(".shell__title-block", "color:#85f9ff;font:600 12px monospace;border-bottom:1px solid #e06ad9;text-shadow:0 0 9px #08c9ff", "≪ 回首頁"),
    "rongan-after-rain": dock(".cover-foot", "font:14px Georgia,serif;color:#ffe9c4;letter-spacing:2px;border-bottom:1px solid #d7ae79;text-shadow:0 1px 4px #000", "← 回首頁"),
    room: dock(".hud__brand", "color:#aeffd1;background:#16281edb;font:12px monospace;border-radius:3px", "↖ 回首頁"),
    shoot_the_duck: overlay(topLeft, "background:#151a20cc;color:#f0f4fa;border:1px solid #526271;font:12px monospace", "‹ 回首頁"),
    sox: dock("#startScreen", "color:#fff;background:#25000b;border:1px solid #ff064e;box-shadow:0 0 9px #f04;font:bold 14px monospace", "« 回首頁"),
    "suprise-demo": dock(".masthead", "font:14px Georgia,serif;color:#e5dece;border-bottom:1px solid #797669;letter-spacing:2px", "↖ 回首頁"),
    taiwan_night_market: dock("#menu footer", "color:#ffcf93;border-left:2px solid #d65d38;letter-spacing:1px;font-weight:700", "‹ 回首頁"),
    untamed: dock(".site-header", "font:italic 15px Georgia,serif;color:#fffbe2;text-shadow:0 1px 5px #172215;text-decoration:underline;text-underline-offset:5px", "↖ 回首頁"),

    "cybermessager/chatgpt": dock(".chat header", "color:#d7a4ff;background:#241d39;border-radius:6px;box-shadow:inset 0 0 0 1px #8756bd", "‹ 回首頁"),
    "cybermessager/claude": dock(".header", "color:#00ffff;border:1px solid #05adce;background:#171735;box-shadow:2px 2px #fd287e", "≪ 回首頁"),
    "cybermessager/gemini": dock(".header", "color:#00ffd1;font:13px monospace;border-left:2px solid", "$ 回首頁"),
    "cybermessager/gemini3": dock(".chat-header", "color:#64fff4;font:12px monospace;background:#082725;letter-spacing:1px", "[← 回首頁]"),
    "signuptest/chatgpt": dock(".card-header", "color:#81eaff;text-decoration:underline;text-underline-offset:4px", "← 回首頁", true),
    "signuptest/claude": dock(".registration-container", "color:#5845ae;background:#f2effd;border-radius:6px", "‹ 回首頁", true),
    "signuptest/deepseek": dock(".card .header", "color:white;border-bottom:1px solid #ffffff80", "↖ 回首頁", true),
    "signuptest/gemini": dock(".container", "color:#295fba;font-weight:600", "← 回首頁", true),
    "signuptest/grok": dock(".register-container", "color:#135eac;border-bottom:1px solid #bad7f8", "‹ 回首頁", true),
    "signuptest/qwen": dock(".info-content", "color:#374681;background:#edf1fc;border-radius:16px", "↖ 回首頁", true),

    "blackhole/chatgpt": dock("#ui", "color:#ffb379;border-bottom:1px solid #ba7546", "↖ 回首頁"),
    "blackhole/claude": dock("#controls", "color:#8cdbff;border-left:2px solid #388bea", "‹ 回首頁"),
    "blackhole/deepseek": dock("#info", "color:#cacaff;background:#232450;border-radius:3px", "← 回首頁"),
    "blackhole/gemini": overlay(bottomLeft, "color:#fff;background:#191923cb;letter-spacing:2px", "← 回首頁"),
    "blackhole/gemini3": dock("#ui-container", "color:#ffcc6c;font:13px monospace", "[ 回首頁 ]"),
    "blackhole/grok": overlay(bottomRight, "color:white;background:#050505ce;border:1px solid #777", "↖ 回首頁"),
    "earthmoonsystem/chatgpt": dock(".ui", "color:#bddaff;background:#152742;border-radius:5px", "‹ 回首頁"),
    "earthmoonsystem/claude": dock("#info", "color:#8cceff;border-bottom:1px solid #6083c9", "↖ 回首頁"),
    "earthmoonsystem/gemini": overlay(bottomRight, "color:#fff;background:#13253fda;border-radius:18px;box-shadow:0 0 12px #76a9ed66", "☾ 回首頁"),
    "earthmoonsystem/gemini3": overlay(bottomLeft, "color:#fff;background:#0b1825db;border-left:2px solid #72c4ff", "← 回首頁"),
    "earthmoonsystem/grok": overlay(topRight, "color:#e2edff;background:#1a2134;border:1px solid #91a4c9;font:13px monospace", "‹ 回首頁"),
    "solarsystem/chatgpt": dock(".hud", "color:#ffdb99;border:1px solid #ad8b56;border-radius:5px", "☀ 回首頁"),
    "solarsystem/claude": dock("#info-panel", "color:#ffd963;font-weight:bold", "‹ 回首頁"),
    "solarsystem/deepseek": overlay(bottomRight, "color:#d5efff;background:#192949;border-radius:4px", "← 回首頁"),
    "solarsystem/gemini": dock(".controls", "color:white;background:#282828;border:1px solid #808080", "‹ 回首頁"),
    "solarsystem/gemini3": overlay(topRight, "color:#ffe0a2;background:#131127d9;border-bottom:1px solid #d79547", "✧ 回首頁"),
    "solarsystem/grok": overlay(bottomLeft, "color:white;background:#0d1d30;border:1px solid #4a79ac", "↖ 回首頁"),
    "solarsystem/kimi": overlay(topRight, "color:#fff;background:#101018cf;font:13px monospace;letter-spacing:1px", "[ 回首頁 ]"),
    "solarsystem/qwen": dock("header", "color:#92e7ff;background:#111d43;border-radius:8px", "← 回首頁"),
  };

  // The two ELSEWHERE scene templates share their own navigation and scene palette.
  if (project === "suprise-demo" && scene) {
    const color = document.querySelector('meta[name="theme-color"]')?.content;
    const ink = scene === "shirasagi" ? "#222" : "#fff";
    layouts[route] = dock("header .tools, .utilities",
      `color:${ink};background:${color};border:1px solid #ffffff55;border-radius:4px;font:12px Georgia,serif`, "↖ 回首頁", true);
  }

  const placement = {
    selfiecat: "@media(max-width:480px){:host{margin-left:-6px}a{padding-inline:4px}}",
    easylog: ":host{margin-inline:8px}a{border-radius:var(--pill);background:var(--glass);border:1px solid var(--edge)}",
    ashfall: ":host{justify-self:start;width:max-content}",
    "course-of-empire": ":host{position:fixed;z-index:31;left:var(--pad,24px);top:calc(var(--pad,24px) + 20px)}@media(max-width:600px){:host{left:10px;top:44px}}",
    "suprise-demo": scene
      ? "@media(max-width:600px){:host{position:absolute;top:calc(100% + 6px);left:0}}"
      : "@media(max-width:480px){:host{position:absolute;right:5%;top:96px}}",
    "cybermessager/chatgpt": "@media(max-width:540px){:host{position:absolute;right:10px;top:64px;z-index:5}}",
    "hell-rider-taipei": "@media(max-width:370px){:host{position:absolute;right:0;top:46px}}",
    untamed: "a{background:#101b0f85;border-radius:3px}",
  };
  const layout = layouts[route];
  if (!layout) return;
  const host = document.createElement("tle-home");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { display:inline-flex; flex:none; pointer-events:auto; align-self:center; line-height:1; }
      a {
        box-sizing:border-box; display:inline-flex; align-items:center; justify-content:center;
        padding:0 10px; min-height:32px; white-space:nowrap; cursor:pointer;
        font-weight:500; line-height:1.2; font-family:inherit; font-size:13px; text-decoration:none;
        ${layout.css}
      }
      a:hover { filter:brightness(1.18); text-decoration:underline; text-underline-offset:4px; }
      a:focus-visible { outline:2px solid currentColor; outline-offset:3px; }
      @media(max-width:600px) { a { font-size:12px; padding-inline:6px; letter-spacing:0; } }
      ${placement[project] || ""}
    </style>
    <a href="https://www.thelonesomeera.com/" aria-label="回首頁 The Lonesome Era">${layout.label}</a>`;

  for (const type of ["pointerdown", "touchstart", "mousedown", "keydown", "click"]) {
    host.addEventListener(type, event => event.stopPropagation());
  }

  function mount() {
    if (layout.selector) {
      const parent = document.querySelector(layout.selector);
      if (!parent) return false;
      if (project === "selfiecat") {
        const language = parent.querySelector("select");
        if (language) language.style.maxWidth = "clamp(78px, 25vw, 160px)";
      }
      if (layout.prepend) parent.prepend(host);
      else parent.append(host);
      return true;
    }
    const [y, x] = layout.position.split(" ");
    host.style.position = "fixed";
    host.style.zIndex = "10000";
    for (const edge of [x, y]) {
      host.style[edge] = "calc(12px + env(safe-area-inset-" + edge + ", 0px))";
    }
    document.body.append(host);
    const controller = new AbortController();
    function dismiss(event) {
      if (event.target === host || (event.type === "keydown" &&
        !["Enter", " ", "w", "ArrowUp"].includes(event.key))) return;
      controller.abort();
      host.remove();
    }
    for (const type of ["pointerdown", "keydown"]) {
      window.addEventListener(type, dismiss, { signal: controller.signal, capture: true });
    }
    return true;
  }

  // Some Vue and React menus are rendered after their entry module loads.
  if (!mount()) {
    const observer = new MutationObserver(() => {
      if (mount()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 15000);
  }
})();
