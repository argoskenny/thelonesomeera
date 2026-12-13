"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MotionToggle } from "./SiteMotion";
import { navigation } from "./navigation";

function SoundSwitch({ showMotion }: { showMotion: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);

  async function toggle() {
    const track = audio.current;
    if (!track) return;
    setError(false);
    if (!track.paused) {
      track.pause();
      return;
    }
    track.volume = 0.28;
    try {
      await track.play();
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) setError(true);
    }
  }

  return (
    <div className="sound-control">
      <audio ref={audio} preload="none" loop
        src="/showcase/course-of-empire/assets/audio/noon.m4a"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {showMotion && <MotionToggle />}
      <button type="button" className="sound-switch" onClick={toggle}
        aria-pressed={playing} aria-label="環境音效" title={playing ? "關閉環境音效" : "開啟環境音效"}>
        <span aria-hidden="true"><i /><i /><i /><i /><i /></span>
      </button>
      {error && <span className="sound-error" role="status">音效無法播放，請重試</span>}
    </div>
  );
}

export default function Header() {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const update = () => header.current?.classList.toggle("is-scrolled", window.scrollY > 24);
    const closeOutside = (event: Event) => {
      if (menu.current?.open && !menu.current.contains(event.target as Node)) menu.current.open = false;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      window.removeEventListener("scroll", update);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, []);

  const links = navigation.map(({ href, label }) => (
    <Link key={href} href={href} className="nav-link"
      aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}
      onClick={() => { if (menu.current) menu.current.open = false; }}>
      {label}
    </Link>
  ));

  return (
    <header className="site-header" ref={header}>
      <div className="site-header__inner page-container">
        <Link href="/" className="brand">The Lonesome Era</Link>
        <nav className="desktop-nav" aria-label="主要導覽">{links}</nav>
        <SoundSwitch showMotion={pathname !== "/"} />
        <details key={pathname} ref={menu} className="mobile-nav" onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}>
          <summary aria-label="導覽選單" aria-controls="mobile-site-navigation">
            <Menu aria-hidden="true" /><X aria-hidden="true" />
          </summary>
          <nav id="mobile-site-navigation" aria-label="手機主要導覽">{links}</nav>
        </details>
      </div>
    </header>
  );
}
