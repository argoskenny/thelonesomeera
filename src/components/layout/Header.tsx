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
  const { paused, toggle } = useMotion();

  useEffect(() => {
    const onScroll = () => header.current?.toggleAttribute("data-scrolled", window.scrollY > 20);
    const dismiss = (event: PointerEvent) => {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerdown", dismiss);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerdown", dismiss);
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
      {label}
    </Link>
  ));

  return (
    <header className="site-header" ref={header}>
      <div className="site-header__inner">
        <Link href="/" className="brand">The Lonesome Era</Link>
        <nav className="site-nav site-nav--desktop" aria-label="主要導覽">{links}</nav>
        <button
          className="motion-toggle"
          type="button"
          aria-label={paused ? "播放主視覺動畫" : "暫停主視覺動畫"}
          title={paused ? "播放動態" : "暫停動態"}
          onClick={toggle}
        >
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </button>
        <details
          ref={menu}
          key={pathname}
          className="mobile-navigation"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
        >
          <summary className="menu-button" aria-label="導覽選單" aria-controls="mobile-site-navigation">
            <Menu className="menu-icon menu-icon--open" aria-hidden="true" />
            <X className="menu-icon menu-icon--close" aria-hidden="true" />
          </summary>
          <nav id="mobile-site-navigation" className="site-nav site-nav--mobile" aria-label="手機主要導覽">
            {links}
          </nav>
        </details>
      </div>
    </header>
  );
}
