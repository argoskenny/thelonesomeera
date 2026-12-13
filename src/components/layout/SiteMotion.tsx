"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { usePathname } from "next/navigation";

const MotionContext = createContext({ paused: true, toggle: () => {} });
export const useMotion = () => useContext(MotionContext);

const preference = "(prefers-reduced-motion: reduce)";
function subscribe(notify: () => void) {
  const media = matchMedia(preference);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

export function MotionToggle() {
  const { paused, toggle } = useMotion();
  const label = paused ? "播放動態" : "暫停動態";
  return (
    <button className="motion-toggle" type="button" onClick={toggle} aria-label={label} title={label}>
      {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
    </button>
  );
}

export default function SiteMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduced = useSyncExternalStore(subscribe, () => matchMedia(preference).matches, () => true);
  const [manualPause, setManualPause] = useState(false);
  const paused = reduced || manualPause;

  useEffect(() => {
    if (paused) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>(".reveal-section"))
      .filter((section) => section.getBoundingClientRect().top >= window.innerHeight);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.removeAttribute("data-waiting");
          observer.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px 6%" });
    sections.forEach((section) => {
      section.dataset.waiting = "";
      observer.observe(section);
    });
    return () => {
      observer.disconnect();
      sections.forEach((section) => delete section.dataset.waiting);
    };
  }, [paused, pathname]);

  return (
    <MotionContext.Provider value={{ paused, toggle: () => setManualPause((value) => !value) }}>
      <div className="site" data-motion={paused ? "still" : "on"}>{children}</div>
    </MotionContext.Provider>
  );
}
