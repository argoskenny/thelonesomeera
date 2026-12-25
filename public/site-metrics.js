// Shared by Next.js and standalone pages. Never collect preview or embedded traffic.
(() => {
  const id = "G-TCF2KN6ESJ"; // GA4 web stream measurement ID
  const sites = ["thelonesomeera.com", "www.thelonesomeera.com"];
  if (!sites.includes(location.hostname) || window.top !== window || window.tleMetrics) return;
  window.tleMetrics = true;

  const preference = "tle-analytics";
  const cookieScope = "; Domain=thelonesomeera.com; Path=/; Secure; SameSite=Lax";
  function choice() {
    try {
      return document.cookie.match(/(?:^|;\s*)tle-analytics=(yes|no)(?:;|$)/)?.[1];
    } catch { return "no"; }
  }

  let context = {};
  let active = false;
  let lastPage = "";
  let group = "";
  let interacted = false;
  let read = false;
  const en = () => document.documentElement.lang.startsWith("en");
  const layer = window.dataLayer = window.dataLayer || [];
  function tag() { layer.push(arguments); }
  function send(event, parameters = {}) {
    if (active && choice() === "yes") tag("event", event, { ...context, ...parameters, send_to: id });
  }

  const sections = {
    "/": "home", "/demo": "demo_catalog", "/demo/ai-hub": "ai_hub",
    "/blog": "blog", "/about": "about", "/about/privacy": "privacy",
  };
  function contentType(path) {
    if (Object.hasOwn(sections, path)) return sections[path];
    if (path === "/selfiecat.html" || path.startsWith("/showcase/")) return "demo";
    if (path.startsWith("/blog/") && path.endsWith(".html")) return "article";
    return "";
  }
  function slug(path) {
    return path.replace(/^\/(?:showcase\/|blog\/)?/, "")
      .replace(/(?:\.en)?\.html$/, "").replace(/\/(?:index)?$/, "");
  }

  function page() {
    const settings = document.querySelector("[data-analytics-settings]");
    if (settings) settings.hidden = false;
    const path = location.pathname;
    const current = location.origin + path;
    if (!active || current === lastPage) return;
    group = contentType(path);
    if (!group) return;
    const referrer = lastPage || (document.referrer ? new URL(document.referrer).origin : "");
    lastPage = current;
    context = {
      page_location: current,
      page_title: document.title,
      page_referrer: referrer,
      content_group: group,
      content_slug: slug(path) || "home",
      site_language: en() ? "en" : "zh",
    };
    tag("set", context);
    send("page_view");
    if (group === "demo") send("demo_view");
    if (group === "article") send("article_view");
  }

  // Keep campaign attribution without passing arbitrary query strings or hashes.
  function campaign() {
    const query = new URLSearchParams(location.search);
    const fields = {};
    for (const key of ["source", "medium", "name", "id", "content"]) {
      const value = query.get(key === "name" ? "utm_campaign" : "utm_" + key);
      if (value && /^[\p{L}\p{N} _.-]{1,80}$/u.test(value)) fields["campaign_" + key] = value;
    }
    return fields;
  }

  function start() {
    if (!contentType(location.pathname) || active || choice() !== "yes") return;
    active = true;
    window.gtag = tag;
    tag("consent", "default", {
      analytics_storage: "granted", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied",
    });
    // Set defaults before the Google tag can initialize the stream automatically.
    const options = {
      send_page_view: false, allow_google_signals: false,
      allow_ad_personalization_signals: false, cookie_expires: 31536000,
      ...campaign(),
    };
    tag("set", options);
    tag("js", new Date());
    tag("config", id, options);
    page();
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "origin";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.append(script);
  }

  function stop() {
    window["ga-disable-" + id] = true;
    for (const item of document.cookie.split(";")) {
      const key = item.trim().split("=")[0];
      if (key === "_ga" || key === "_ga_" + id.slice(2)) {
        document.cookie = key + "=; Max-Age=0" + cookieScope;
      }
    }
    if (active) location.reload();
  }

  function promptForAnalytics() {
    if (document.querySelector("tle-privacy")) return;
    const host = document.createElement("tle-privacy");
    const root = host.attachShadow({ mode: "open" });
    const english = en();
    root.innerHTML = `
      <style>
        :host { all:initial; position:fixed; inset:auto 12px max(12px,env(safe-area-inset-bottom)); z-index:2147483647; pointer-events:none; }
        aside { pointer-events:auto; margin:auto; max-width:680px; background:#151515; color:#faf9f6; border:1px solid #666;
          padding:14px 18px; border-radius:12px; box-shadow:0 4px 24px #0004; font:14px/1.55 system-ui,sans-serif;
          display:flex; align-items:center; gap:14px; flex-wrap:wrap; }
        div { flex:1 1 300px; }
        a { color:inherit; text-underline-offset:3px; }
        button { background:transparent; color:inherit; font:inherit; border:1px solid #aaa;
          padding:8px 14px; border-radius:6px; min-height:44px; cursor:pointer; flex:1 0 auto; }
        button:hover, button:focus-visible { background:#faf9f6; color:#151515; }
      </style>
      <aside aria-label="${english ? "Analytics cookies" : "分析 Cookie"}">
        <div>${english ? "Allow Google Analytics cookies to measure visits, article reading and demo interactions?" : "是否允許使用 Google Analytics Cookie，統計瀏覽、文章閱讀與 Demo 互動？"}
        <a href="/about/privacy" target="_blank" rel="noopener">${english ? "Privacy Policy" : "隱私權政策"}</a></div>
        <button value="no">${english ? "Decline" : "拒絕"}</button>
        <button value="yes">${english ? "Allow" : "同意"}</button>
      </aside>`;
    for (const type of ["pointerdown", "pointerup", "keydown", "keyup", "touchstart", "touchend"]) {
      host.addEventListener(type, event => event.stopPropagation());
    }
    host.addEventListener("click", event => event.stopPropagation());
    root.querySelectorAll("button").forEach(button => button.onclick = () => {
      host.remove();
      document.cookie = preference + "=" + button.value + "; Max-Age=15552000" + cookieScope;
      if (button.value === "yes") start();
      else stop();
    });
    document.body.append(host);
    const selected = choice();
    if (selected) {
      const current = root.querySelector('button[value="' + selected + '"]');
      current.setAttribute("aria-pressed", "true");
      current.textContent += " ✓";
      current.focus();
    }
  }

  document.addEventListener("click", event => {
    const el = event.target;
    if (!(el instanceof Element)) return;
    if (el.closest("[data-analytics-settings]")) return promptForAnalytics();
    const a = el.closest("a[href]");
    if (!a || !active) return;
    const click = (event, target) => send(event, { link_target: target });
    if (a.matches(".language-toggle,#tle-language")) click("language_switch", en() ? "zh" : "en");
    else if (a.protocol === "mailto:") click("contact_click", "email");
    else if (a.hostname === "forms.gle" ||
      (a.hostname === "docs.google.com" && a.pathname.startsWith("/forms/"))) click("contact_click", "form");
    else if (["youtu.be", "www.youtube.com", "youtube.com"].includes(a.hostname)) click("trailer_click", "youtube");
    else if (sites.includes(a.hostname)) {
      const type = contentType(a.pathname);
      if (type === "demo" || type === "article") click(type + "_click", slug(a.pathname));
      else if (a.pathname === "/rss.xml") click("rss_click", "rss");
    } else if (a.protocol === "https:") click("outbound_click", "external");
  }, true);

  function readingProgress() {
    if (!active || read || group !== "article") return;
    const article = document.querySelector(".article-content");
    if (!article) return;
    const rect = article.getBoundingClientRect();
    if (rect.height && innerHeight - rect.top >= rect.height * 0.9) {
      read = true;
      send("article_scroll_90");
    }
  }
  window.addEventListener("scroll", readingProgress, { passive: true });

  function interact(event) {
    if (!active || interacted || group !== "demo" || !event.isTrusted ||
      event.target.closest?.("tle-privacy,a,input,textarea,select,[contenteditable]")) return;
    if (event.type === "keydown" && !["Space", "Enter", "ArrowUp", "KeyW"].includes(event.code)) return;
    interacted = true;
    send("demo_interaction");
  }
  document.addEventListener("pointerdown", interact, true);
  document.addEventListener("keydown", interact, true);

  function syncChoice() {
    if (choice()) document.querySelector("tle-privacy")?.remove();
    if (choice() === "yes") start();
    else if (active) stop();
  }
  window.addEventListener("tle:navigation", page);
  window.addEventListener("pageshow", syncChoice);
  window.addEventListener("focus", syncChoice);
  page();
  if (!contentType(location.pathname)) return;
  if (choice()) syncChoice();
  else promptForAnalytics();
})();
