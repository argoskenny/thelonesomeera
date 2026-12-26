// Shared by the published standalone pages, including games without a framework.
(() => {
  const config = document.currentScript.dataset;
  const url = new URL(location.href);
  const explicit = url.searchParams.get("lang");
  let cookie;
  try {
    cookie = document.cookie.match(/(?:^|; )tle-lang=(en|zh)(?:;|$)/)?.[1];
  } catch { /* Restricted WebViews can still use the URL and browser locale. */ }
  const englishPage = url.pathname.endsWith(".en.html");
  const browser = /^zh(?:-|$)/i.test(navigator.languages?.[0] || navigator.language) ? "zh" : "en";
  const language = ["en", "zh"].includes(explicit) ? explicit : englishPage ? "en" : cookie || browser;
  const en = language === "en";
  function save(next) {
    try {
      document.cookie = "tle-lang=" + next + "; Max-Age=31536000; Path=/; SameSite=Lax";
    } catch { /* Explicit language links also work without cookies. */ }
    if (config.native && next !== window.tleLanguage.current) {
      const address = new URL(location.href);
      address.searchParams.set("lang", next);
      history.replaceState(history.state, "", address);
    }
    document.documentElement.lang = next === "en" ? "en" : "zh-Hant";
    window.tleLanguage.current = next;
  }
  window.tleLanguage = { current: language, save };
  document.documentElement.lang = en ? "en" : "zh-Hant";
  if (explicit === language) save(language);

  const target = new URL(location.href);
  target.pathname = target.pathname.replace(/\.en\.html$/, ".html");
  target.searchParams.set("lang", en ? "zh" : "en");
  if (config.article && en !== englishPage) {
    url.pathname = url.pathname.replace(/(?:\.en)?\.html$/, en ? ".en.html" : ".html");
    location.replace(url);
    return;
  }

  // Load only after the article language redirect has been resolved.
  document.addEventListener("DOMContentLoaded", () => {
    if (document.querySelector('meta[name="robots"][content*="noindex"]')) return;
    const metrics = document.createElement("script");
    metrics.src = "/site-metrics.js";
    document.head.append(metrics);
  });

  function controls() {
    if (config.native) return;
    const picker = document.querySelector("#langSelect") ||
      document.querySelector("select option[value='zh-TW']")?.parentElement;
    if (picker && url.pathname.includes("/ai-chatroom/")) {
      for (const option of [...picker.options].slice(2)) option.hidden = true;
      picker.selectedIndex = en ? 1 : 0;
      picker.addEventListener("change", () => { location.assign(target); });
      return;
    }
    const link = document.createElement("a");
    link.id = "tle-language";
    link.href = target.href;
    link.addEventListener("focus", () => link.style.outline = "3px solid #f7bc44");
    link.addEventListener("blur", () => link.style.outline = "");
    link.lang = en ? "zh-Hant" : "en";
    link.textContent = en ? "繁中" : "EN";
    link.title = en ? "切換至繁體中文" : "Switch to English";
    link.setAttribute("translate", "no");
    link.style.cssText = "position:fixed;right:max(8px,env(safe-area-inset-right));bottom:max(12%,env(safe-area-inset-bottom));z-index:2147483646;display:grid;place-items:center;box-sizing:border-box;min-width:42px;height:36px;padding:0 8px;background:#111e;color:white;border:1px solid #fff6;border-radius:20px;font:600 13px/1 system-ui;letter-spacing:0;text-decoration:none;pointer-events:auto;touch-action:manipulation";
    link.addEventListener("pointerdown", event => event.stopPropagation());
    link.addEventListener("click", event => event.stopPropagation());
    document.body.append(link);
    document.addEventListener("pointerlockchange", () => {
      link.style.display = document.pointerLockElement ? "none" : "grid";
    });
  }
  document.addEventListener("DOMContentLoaded", controls);
  if (config.native || config.article) return;

  const messages = window.tleCopy[language];
  const normalize = value => value.trim().replace(/\s+/g, " ");
  const han = /[\u3400-\u9fff]/;
  function translate(value) {
    if (typeof value !== "string") return value;
    if (en && value.trim() === "。") return ".";
    if (en && !han.test(value)) return value;
    const key = normalize(value);
    if (!key) return value;
    let result = Object.hasOwn(messages, key) ? messages[key] : null;
    // Translate complete sentences with changing values, preserving number order and precision.
    if (!result && /[0-9]/.test(key)) {
      const numbers = [];
      const pattern = key.replace(/\d+(?:\.\d+)?/g, number => {
        numbers.push(number);
        return "{" + (numbers.length - 1) + "}";
      });
      if (Object.hasOwn(messages, pattern)) {
        result = messages[pattern].replace(/\{(\d+)\}/g, (_, index) => numbers[index]);
      }
    }
    // Counters, key bindings and player stats interpolate numbers at runtime.
    if (!result && en) {
      result = key.replace(/[\u3400-\u9fff]+/g, word => messages[word] || word)
        .replaceAll("、", ", ").replaceAll("，", ", ").replaceAll("。", ". ");
    } else if (!result) {
      result = key.replace(/[A-Za-z]+(?: [A-Za-z]+)*/g, word =>
        Object.hasOwn(messages, word) ? messages[word] : word);
    }
    return result === key ? value : value.replace(value.trim(), () => result);
  }
  window.tleLanguage.text = translate;
  const attributes = ["aria-label", "title", "placeholder", "alt"];
  const ignore = "script,style,pre,code,textarea,[contenteditable],[translate=no],#langSelect,.material-icons,.message.user";
  const userMessage = ".message.sent,.message.own,.msg.me,.msg.out";
  function localize(node, dynamic = false) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!node.parentElement || node.parentElement.closest(ignore)) return;
      if (dynamic && node.parentElement.closest(userMessage)) return;
      const next = translate(node.data);
      if (next !== node.data) node.data = next;
    } else if (node.nodeType === Node.ELEMENT_NODE && !node.matches(ignore)) {
      for (const name of attributes) {
        const value = node.getAttribute(name);
        if (!value) continue;
        const next = translate(value);
        if (value !== next) node.setAttribute(name, next);
      }
    }
  }
  function visit(root, dynamic = false) {
    localize(root, dynamic);
    if (!root.firstChild) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) localize(walker.currentNode, dynamic);
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (en && !englishPage && config.title) document.title = config.title + " | The Lonesome Era";
    visit(document.body);
    // Only observe the changed nodes. Disconnect for our own edits to avoid loops.
    const options = { subtree: true, childList: true, characterData: true, attributeFilter: attributes };
    const observer = new MutationObserver(records => {
      observer.disconnect();
      for (const record of records) {
        if (record.type === "childList") record.addedNodes.forEach(node => visit(node, true));
        else localize(record.target, true);
      }
      observer.observe(document.body, options);
    });
    observer.observe(document.body, options);
  });
})();
