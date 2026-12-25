"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMotion } from "@/components/layout/SiteMotion";
import { runPortal } from "./portal-motion";

const scenes = [
  { id: "pass", label: "山城落日" },
  { id: "tide", label: "深海巨鯨" },
  { id: "spire", label: "懸空遺跡" },
] as const;

type Scene = (typeof scenes)[number]["id"];
type PortalProps = {
  scene: Scene;
  children: ReactNode;
  footer?: ReactNode;
  destination?: string;
};

export default function Portal({ scene, children, footer, destination }: PortalProps) {
  const [index, setIndex] = useState(0);
  const [mounted, setMounted] = useState([0]);
  const requested = useRef(0);
  const decoded = useRef(new Set([0]));
  const root = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const { en, paused } = useMotion();
  const frames = destination ? scenes : scenes.filter((item) => item.id === scene);

  useEffect(() => {
    if (paused || !root.current) return;
    return runPortal(root.current, Boolean(destination));
  }, [paused, destination]);

  function prepare(by: number) {
    const next = (requested.current + by + frames.length) % frames.length;
    setMounted(items => items.includes(next) ? items : [...items, next]);
    return next;
  }

  function step(by: number) {
    const next = prepare(by);
    requested.current = next;
    if (decoded.current.has(next)) setIndex(next);
  }

  return (
    <div className={destination ? "portal portal--home" : "portal portal--inner"} ref={root}>
      <div
        className="portal__stage"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          swipe.current = destination && event.touches.length === 1
            ? { x: touch.clientX, y: touch.clientY }
            : null;
        }}
        onTouchEnd={(event) => {
          if (!swipe.current) return;
          const dx = event.changedTouches[0].clientX - swipe.current.x;
          const dy = event.changedTouches[0].clientY - swipe.current.y;
          swipe.current = null;
          if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 2)) step(dx < 0 ? 1 : -1);
        }}
      >
        <div className="portal__view" aria-hidden="true">
          <div className="portal__plane">
            {frames.map((frame, i) => mounted.includes(i) && (
              <Image
                key={frame.id}
                className={i === index ? "portal__scene is-active" : "portal__scene"}
                src={`/images/era/${frame.id}.webp`}
                alt=""
                fill
                unoptimized
                fetchPriority={i === 0 ? "high" : "auto"}
                loading="eager"
                onLoad={() => {
                  decoded.current.add(i);
                  if (requested.current === i) setIndex(i);
                }}
                onError={() => {
                  if (i === 0) return;
                  setMounted(items => items.filter(item => item !== i));
                  if (requested.current === i) requested.current = index;
                }}
              />
            ))}
            <div className="portal__light" />
          </div>
          {destination && (
            <div className="portal__beyond">
              <Image src={destination} alt="" fill unoptimized />
            </div>
          )}
          <canvas className="portal__embers" />
        </div>
        <div className="portal__content">
          {children}
          {destination && (
            <div className="hero-foot">
              {footer}
              <div className="scene-nav" role="group" aria-label={en ? "Scenes" : "主視覺場景"}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight") step(1);
                  if (event.key === "ArrowLeft") step(-1);
                }}
              >
                <span className="scene-nav__count" aria-live="polite" aria-atomic="true">
                  0{index + 1}<span className="sr-only">{en ? ({ pass: "Sunset", tide: "Whale", spire: "Ruins" })[frames[index].id] : frames[index].label}</span>
                </span>
                <span className="scene-nav__track" aria-hidden="true">
                  <span style={{ transform: `translateX(${index * 100}%)` }} />
                </span>
                <span aria-hidden="true">0{frames.length}</span>
                <button type="button" onPointerEnter={() => prepare(-1)} onFocus={() => prepare(-1)}
                  onClick={() => step(-1)} aria-label={en ? "Previous scene" : "上一個場景"}>
                  <ArrowLeft aria-hidden="true" />
                </button>
                <button type="button" onPointerEnter={() => prepare(1)} onFocus={() => prepare(1)}
                  onClick={() => step(1)} aria-label={en ? "Next scene" : "下一個場景"}>
                  <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
