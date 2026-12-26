// Keep each link inside the demo's own navigation or title screen where possible.
// Canvas-only scenes use a designated HUD position and leave on first interaction.
(() => {
  if (window.top !== window || document.querySelector("tle-home")) return;

  const route = location.pathname.replace(/\.en\.html$/, ".html").replace(/^\/showcase\/|^\//, "")
    .replace(/(?:\/index)?\.html$|\/$/, "");
  const [project, scene] = route.split("/");
  const dock = (selector, css, prepend = false) => ({ selector, css, prepend });
  const overlay = (position, css) => ({ position, css });
  const topLeft = "top left";
  const topRight = "top right";
  const bottomLeft = "bottom left";
  const bottomRight = "bottom right";

  const layouts = {
    "sonic-river": dock("#author", "color:white;background:#061d3c80;font-weight:700;border:1px solid #ffffff50;border-radius:6px;min-height:38px"),
    "magpie-guard": dock("#menu", "color:white;background:#102b25bf;border:1px solid #ffffff70;border-radius:24px;font-weight:700"),
    steamrunner: dock("#actions", "color:#f6daa7;background:#0d171ada;border:1px solid #d8b675ac;font-family:var(--serif);letter-spacing:1px", true),
    inkverse: dock("main", "color:#312d27;background:#faf6ebb8;border-left:3px solid #ad412f;font-family:serif;letter-spacing:2px"),
    afterimage: dock("#hud", "color:inherit;letter-spacing:1px;border-bottom:1px solid currentColor;padding-inline:0"),
    "taipei-titans": dock("#home", "color:#fff;border-left:3px solid #ff462f;background:#101721ba;font-weight:800;letter-spacing:1px"),
    resonance: dock("main", "color:white;background:#0008;border:1px solid #ffffff65;border-radius:20px;font-family:monospace"),
    "neon-deity": dock("#frame", "color:#ffccd7;background:#190e1cbb;border-left:2px solid #ff275a;font:12px monospace;letter-spacing:2px"),
    "weight-of-silence": dock(".frame", "color:#f3ecda;font:italic 14px Georgia,serif;border-bottom:1px solid #f3ecda88;text-shadow:0 1px 4px #000"),
    "iron-pour": dock("#menu .branding", "color:#ffd29a;background:#110f0dd9;border-left:4px solid #f98530;font-weight:800;letter-spacing:1px"),
    selfiecat: dock("header nav", "color:#146656;background:#fff5d9;border:1px solid #d8c49d;border-radius:18px;font-weight:700"),
    "ai-chatroom": dock(".chat-header-row", "color:#ffb345;border-left:3px solid;background:#241f1b;letter-spacing:1px"),
    "ai-chatroom/v2": dock(".main-chat header", "color:inherit;font:600 13px monospace;text-decoration:underline"),
    "ai-chatroom/v3": dock(".header-line1", "color:#ffc068;border:1px dashed #ba8647;font-family:monospace"),
    "ailecture/prompt": dock(".header", "background:#fff;color:#343a40;border-radius:4px"),
    "androidtest/bridge-test": dock(".container", "color:#0064c8;font-weight:600", true),
    androidtest: dock(".card", "color:#1767b5;border-bottom:1px solid #d7e3ed", true),

    "qingtian-lane": overlay(topLeft, "color:#fff3da;background:#15151db8;border:1px solid #ffffff38;border-radius:18px;backdrop-filter:blur(12px)"),
    ashfall: dock("#home nav", "color:#ffbe68;background:#161615cc;border-left:3px solid #ee9133;font-weight:800;letter-spacing:2px;justify-self:start"),
    bpd: overlay(topLeft, "color:#f8deaa;border:1px double #af9665;background:#0d1923;font-family:serif"),
    "callofduty/gpt-6-3-astra-max": dock("#credit", "color:#ffcf45;background:#12212bbf;border-radius:4px"),
    "callofduty/codex53": dock(".panel", "color:#bbddff;border-left:2px solid #7090ad;font-family:monospace"),
    "callofduty/gemini3": overlay(bottomRight, "color:#61ff42;background:#030903;border:1px solid;font-family:monospace"),
    "callofduty/opus46": overlay(topLeft, "color:#fff1e8;letter-spacing:3px;border-bottom:1px solid #e8a17c"),
    cod2: dock(".card", "color:#dae7ed;border-top:1px solid #ffffff42;letter-spacing:1px"),
    colorful_kart: overlay(topRight, "background:#ffdc38;color:#18274c;font-weight:900;border:2px solid white;border-radius:8px;box-shadow:0 3px #1d3f78;transform:skew(-7deg)"),
    "course-of-empire": dock("body", "font:italic 14px Georgia,serif;color:#f1e3c8;letter-spacing:1px;text-shadow:0 1px 4px #21170e"),
    easylog: dock("nav", "color:#fff;background:#10417455;border:1px solid #ffffff85;border-radius:8px;backdrop-filter:blur(8px);font-weight:500"),
    "hell-rider-2": dock(".system-tools", "color:#ffe5a5;background:#1d382f;border:1px solid #bc9d60;box-shadow:inset 0 -3px #10251c;font:bold 12px monospace", true),
    "hell-rider-3": dock(".system-tools", "color:#fff;background:#141617d9;border-left:4px solid #ff5617;font-weight:900;transform:skew(-8deg);letter-spacing:1px", true),
    "hell-rider-taipei": dock(".hr-tools", "background:#14171bc9;color:#ffeade;border-bottom:2px solid #ff782b;font-weight:800;font-style:italic", true),
    hellrider: overlay(topLeft, "background:#20183e;color:#ffdb7b;box-shadow:3px 3px #e34389,-2px -2px #57d5ff;font:bold 13px monospace"),
    "mini-minecraft": dock("#ui", "background:#4d623a;color:white;border:2px outset #aec996;text-shadow:1px 2px #222;font-family:monospace"),
    mini_fantasy: dock(".intro-content", "background:#fff1be;color:#664018;border-radius:14px;border:2px solid #925e32;box-shadow:0 3px #64442b;font-weight:800"),
    mma: dock(".topbar", "color:#f2d9ac;border-inline:1px solid #927c54;font:14px Georgia,serif;letter-spacing:2px"),
    pulsesync: dock(".shell__title-block", "color:#85f9ff;font:600 12px monospace;border-bottom:1px solid #e06ad9;text-shadow:0 0 9px #08c9ff"),
    "rongan-after-rain": dock(".cover-foot", "font:14px Georgia,serif;color:#ffe9c4;letter-spacing:2px;border-bottom:1px solid #d7ae79;text-shadow:0 1px 4px #000"),
    room: dock(".hud__brand", "color:#aeffd1;background:#16281edb;font:12px monospace;border-radius:3px"),
    shoot_the_duck: overlay(topLeft, "background:#151a20cc;color:#f0f4fa;border:1px solid #526271;font:12px monospace"),
    sox: dock("#startScreen", "color:#fff;background:#25000b;border:1px solid #ff064e;box-shadow:0 0 9px #f04;font:bold 14px monospace"),
    "suprise-demo": dock(".masthead", "font:14px Georgia,serif;color:#e5dece;border-bottom:1px solid #797669;letter-spacing:2px"),
    taiwan_night_market: dock("#menu footer", "color:#ffcf93;border-left:2px solid #d65d38;letter-spacing:1px;font-weight:700"),
    untamed: dock(".site-header", "font:italic 15px Georgia,serif;color:#fffbe2;text-shadow:0 1px 5px #172215;text-decoration:underline;text-underline-offset:5px"),

    "cybermessager/gpt-6-3-astra-max": dock("#chat", "color:#eee6ff;background:#180e21;border-bottom:1px solid #63596e;font:12px monospace", true),
    "cybermessager/chatgpt": dock(".chat header", "color:#d7a4ff;background:#241d39;border-radius:6px;box-shadow:inset 0 0 0 1px #8756bd"),
    "cybermessager/claude": dock(".header", "color:#00ffff;border:1px solid #05adce;background:#171735;box-shadow:2px 2px #fd287e"),
    "cybermessager/gemini": dock(".header", "color:#00ffd1;font:13px monospace;border-left:2px solid"),
    "cybermessager/gemini3": dock(".chat-header", "color:#64fff4;font:12px monospace;background:#082725;letter-spacing:1px"),
    "signuptest/chatgpt": dock(".card-header", "color:#81eaff;text-decoration:underline;text-underline-offset:4px", true),
    "signuptest/claude": dock(".registration-container", "color:#5845ae;background:#f2effd;border-radius:6px", true),
    "signuptest/deepseek": dock(".card .header", "color:white;border-bottom:1px solid #ffffff80", true),
    "signuptest/gemini": dock(".container", "color:#295fba;font-weight:600", true),
    "signuptest/grok": dock(".register-container", "color:#135eac;border-bottom:1px solid #bad7f8", true),
    "signuptest/qwen": dock(".info-content", "color:#374681;background:#edf1fc;border-radius:16px", true),

    "blackhole/gpt-6-3-astra-max": dock("header", "color:#ffd078;background:#16100dcc;border:1px solid #92633b;border-radius:6px"),
    "blackhole/chatgpt": dock("#ui", "color:#ffb379;border-bottom:1px solid #ba7546"),
    "blackhole/claude": dock("#controls", "color:#8cdbff;border-left:2px solid #388bea"),
    "blackhole/deepseek": dock("#info", "color:#cacaff;background:#232450;border-radius:3px"),
    "blackhole/gemini": overlay(bottomLeft, "color:#fff;background:#191923cb;letter-spacing:2px"),
    "blackhole/gemini3": dock("#ui-container", "color:#ffcc6c;font:13px monospace"),
    "blackhole/grok": overlay(bottomRight, "color:white;background:#050505ce;border:1px solid #777"),
    "earthmoonsystem/chatgpt": dock(".ui", "color:#bddaff;background:#152742;border-radius:5px"),
    "earthmoonsystem/claude": dock("#info", "color:#8cceff;border-bottom:1px solid #6083c9"),
    "earthmoonsystem/gemini": overlay(bottomRight, "color:#fff;background:#13253fda;border-radius:18px;box-shadow:0 0 12px #76a9ed66"),
    "earthmoonsystem/gemini3": overlay(bottomLeft, "color:#fff;background:#0b1825db;border-left:2px solid #72c4ff"),
    "earthmoonsystem/grok": overlay(topRight, "color:#e2edff;background:#1a2134;border:1px solid #91a4c9;font:13px monospace"),
    "solarsystem/gpt-6-3-astra-max": dock("header", "color:#ffda92;background:#0b1020cc;border:1px solid #867753;border-radius:18px"),
    "solarsystem/chatgpt": dock(".hud", "color:#ffdb99;border:1px solid #ad8b56;border-radius:5px"),
    "solarsystem/claude": dock("#info-panel", "color:#ffd963;font-weight:bold"),
    "solarsystem/deepseek": overlay(bottomRight, "color:#d5efff;background:#192949;border-radius:4px"),
    "solarsystem/gemini": dock(".controls", "color:white;background:#282828;border:1px solid #808080"),
    "solarsystem/gemini3": overlay(topRight, "color:#ffe0a2;background:#131127d9;border-bottom:1px solid #d79547"),
    "solarsystem/grok": overlay(bottomLeft, "color:white;background:#0d1d30;border:1px solid #4a79ac"),
    "solarsystem/kimi": overlay(topRight, "color:#fff;background:#101018cf;font:13px monospace;letter-spacing:1px"),
    "solarsystem/qwen": dock("header", "color:#92e7ff;background:#111d43;border-radius:8px"),
  };

  // The two ELSEWHERE scene templates share their own navigation and scene palette.
  if (project === "suprise-demo" && scene) {
    const color = document.querySelector('meta[name="theme-color"]')?.content;
    const ink = scene === "shirasagi" ? "#222" : "#fff";
    layouts[route] = dock("header .tools, .utilities",
      `color:${ink};background:${color};border:1px solid #ffffff55;border-radius:4px;font:12px Georgia,serif`, true);
  }

  const placement = {
    "magpie-guard": ":host{position:absolute;left:6%;bottom:max(4%,env(safe-area-inset-bottom))}",
    "taipei-titans": ":host{position:absolute;top:5%;left:5%}",
    "iron-pour": ":host{position:absolute;top:calc(100% + 6px);left:0}",
    inkverse: ":host{position:fixed;left:5%;bottom:6%;z-index:5}",
    afterimage: ":host{top:48px;left:0}",
    resonance: ":host{position:fixed;top:calc(var(--baseline) + env(safe-area-inset-top) + 23px);left:var(--edge);z-index:5}",
    "neon-deity": ":host{position:absolute;left:var(--edge);top:calc(var(--base) + 58px)}",
    "weight-of-silence": ":host{position:absolute;left:var(--edge);top:calc(var(--pad) + 46px)}",
    "solarsystem/gpt-6-3-astra-max": ":host{position:absolute;left:0;top:calc(100% + 10px)}",
    "blackhole/gpt-6-3-astra-max": ":host{position:absolute;left:0;top:calc(100% + 10px)}",
    "cybermessager/gemini3": "@media(max-width:540px){:host{margin-left:auto}}",
    selfiecat: "@media(max-width:480px){:host{margin-left:-6px}a{padding-inline:4px}}",
    easylog: ":host{margin-inline:8px}a{border-radius:var(--pill);background:var(--glass);border:1px solid var(--edge)}",
    ashfall: ":host{justify-self:start;width:max-content}",
    "course-of-empire": ":host{position:fixed;z-index:31;left:var(--pad,24px);top:calc(var(--pad,24px) + 20px)}@media(max-width:600px){:host{left:10px;top:44px}}",
    "suprise-demo": scene
      ? "@media(max-width:600px){:host{position:absolute;top:calc(100% + 6px);left:0}}"
      : "@media(max-width:480px){:host{position:absolute;right:5%;top:96px}}",
    "cybermessager/chatgpt": "@media(max-width:540px){:host{margin-left:auto}}",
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
      ${placement[route] || placement[project] || ""}
    </style>
    <a href="https://thelonesomeera.com/"></a>`;
  const link = root.querySelector("a");
  function updateLabel() {
    link.textContent = document.documentElement.lang.startsWith("zh") ? "← 回作者官網" : "← Author’s site";
  }
  updateLabel();
  if (document.querySelector("script[data-native]")) {
    new MutationObserver(updateLabel).observe(document.documentElement, { attributeFilter: ["lang"] });
  }

  for (const type of ["pointerdown", "touchstart", "mousedown", "keydown", "click"]) {
    host.addEventListener(type, event => event.stopPropagation());
  }

  function mount() {
    if (layout.selector) {
      const parent = document.querySelector(layout.selector);
      if (!parent) return false;
      if (route === "cybermessager/chatgpt" || route === "cybermessager/gemini3") {
        parent.style.flexWrap = "wrap";
      }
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
