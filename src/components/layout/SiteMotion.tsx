"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const MotionContext = createContext({ en: false, paused: true, toggle: () => {} });
export const useMotion = () => useContext(MotionContext);

const preference = "(prefers-reduced-motion: reduce)";
function subscribe(notify: () => void) {
  const media = matchMedia(preference);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

export default function SiteMotion({ children, en }: { children: React.ReactNode; en: boolean }) {
  const pathname = usePathname();
  useEffect(() => {
    window.dispatchEvent(new Event("tle:navigation"));
  }, [pathname]);

  const reduced = useSyncExternalStore(subscribe, () => matchMedia(preference).matches, () => true);
  const [override, setOverride] = useState<boolean>();
  const paused = override ?? reduced;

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
    <MotionContext.Provider value={{ en, paused, toggle: () => setOverride(!paused) }}>
      <div className="site" data-motion={paused ? "still" : "on"}>{children}</div>
    </MotionContext.Provider>
  );
}
