"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Pause, Play, X } from "lucide-react";
import { useMotion } from "./SiteMotion";

const navigation = [
  { href: "/", label: "首頁" },
  { href: "/demo", label: "Demo" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
];

export default function Header() {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const { en, paused, toggle } = useMotion();

  useEffect(() => {
    const onScroll = () => header.current?.toggleAttribute("data-scrolled", window.scrollY > 20);
    const dismiss = (event: Event) => {
      if (menu.current?.open && !menu.current.contains(event.target as Node)) menu.current.open = false;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  const links = navigation.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      className="site-nav__link"
      aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}
      onClick={() => { if (menu.current) menu.current.open = false; }}
    >
      {en && href === "/" ? "Home" : label}
    </Link>
  ));

  return (
    <header className="site-header" ref={header}>
      <div className="site-header__inner">
        <Link href="/" className="brand">The Lonesome Era</Link>
        <nav className="site-nav site-nav--desktop" aria-label={en ? "Navigation" : "主要導覽"}>{links}</nav>
        <a
          className="language-toggle"
          href={pathname + (en ? "?lang=zh" : "?lang=en")}
          hrefLang={en ? "zh-Hant" : "en"}
          aria-label={en ? "切換至繁體中文" : "Switch to English"}
        >
          {en ? "繁中" : "EN"}
        </a>
        <button
          className="motion-toggle"
          type="button"
          aria-label={en ? (paused ? "Play animation" : "Pause animation") : paused ? "播放主視覺動畫" : "暫停主視覺動畫"}
          title={en ? (paused ? "Play" : "Pause") : paused ? "播放動態" : "暫停動態"}
          onClick={toggle}
        >
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </button>
        <details
          ref={menu}
          key={pathname}
          className="mobile-navigation"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
        >
          <summary className="menu-button" aria-label={en ? "Menu" : "導覽選單"} aria-controls="mobile-site-navigation">
            <Menu className="menu-icon menu-icon--open" aria-hidden="true" />
            <X className="menu-icon menu-icon--close" aria-hidden="true" />
          </summary>
          <nav id="mobile-site-navigation" className="site-nav site-nav--mobile" aria-label={en ? "Mobile navigation" : "手機主要導覽"}>
            {links}
          </nav>
        </details>
      </div>
    </header>
  );
}
