"use client";

import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MotionToggle, useMotion } from "@/components/layout/SiteMotion";
import { mountPassage } from "./portal-motion";

const scenes = [
  { name: "portal", label: "金色海門" },
  { name: "dusk", label: "暮色遺跡" },
  { name: "night", label: "月夜城堡" },
];

export default function Portal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const [scene, setScene] = useState(0);
  const { paused } = useMotion();
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const step = (direction: number) => {
    setScene((current) => (current + direction + scenes.length) % scenes.length);
  };

  useEffect(() => {
    if (root.current && !paused) return mountPassage(root.current);
  }, [paused, scene]);

  return (
    <section ref={root} className="passage" data-scene={scenes[scene].name} data-paused={paused}>
      <div className="passage-stage"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          swipe.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchCancel={() => { swipe.current = null; }}
        onTouchEnd={(event) => {
          if (!swipe.current) return;
          const dx = event.changedTouches[0].clientX - swipe.current.x;
          const dy = event.changedTouches[0].clientY - swipe.current.y;
          swipe.current = null;
          if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 2)) step(dx < 0 ? 1 : -1);
        }}
      >
        <div className="landscape">
          <div className="painting">
            {scenes.map(({ name }, index) => (
              <Image key={name} className={scene === index ? "scene active" : "scene"}
                src={`/images/threshold/${name}.webp`} fill alt="" unoptimized
                loading="eager" fetchPriority={index === 0 ? "high" : "low"} />
            ))}
            <div className="aperture">
              <Image src="/images/threshold/beyond.webp" alt="" fill unoptimized fetchPriority="low" />
            </div>
            <div className="light" />
            {scene === 0 && (
              <a className="gate-link" href="#playgrounds" aria-label="穿過圓門，瀏覽精選作品" tabIndex={-1} />
            )}
          </div>
        </div>
        <canvas className="gold-dust" aria-hidden="true" />
        {children}
        <div className="hero-foot page-container">
          <a href="#playgrounds" className="explore">
            <ArrowDown aria-hidden="true" /><span>Scroll to explore</span>
          </a>
          <span className="hero-caption">程式、遊戲與創作筆記</span>
          <div className="scenes" role="group" aria-label="首頁風景"
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
              event.preventDefault();
              const direction = event.key === "ArrowRight" ? 1 : -1;
              const next = (scene + direction + scenes.length) % scenes.length;
              event.currentTarget.querySelectorAll<HTMLButtonElement>(".scene-choice")[next]?.focus();
              step(direction);
            }}
          >
            <MotionToggle />
            <span className="scene-counter" aria-hidden="true">0{scene + 1}<i />03</span>
            {scenes.map(({ name, label }, index) => (
              <button key={name} type="button" className="scene-choice" aria-pressed={scene === index}
                aria-label={label} title={label} onClick={() => setScene(index)}>
                <Image width={114} height={66} unoptimized
                  src={`/images/threshold/${name}-thumb.webp`} alt="" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
