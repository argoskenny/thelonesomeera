"use client";

import { useEffect, useRef, useState } from "react";

type CategoryLink = { id: string; label: string; count: number };

export default function CategoryNav({ label, links }: { label: string; links: CategoryLink[] }) {
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState(links[0].id);

  useEffect(() => {
    const bar = nav.current;
    if (!bar) return;
    const sections = links.map(({ id }) => document.getElementById(id));
    const update = () => {
      // On tall screens the last banner can stop short of the sticky bar.
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const edge = atEnd ? window.innerHeight : bar.getBoundingClientRect().bottom + 2;
      const current = sections.findLast(section => section && section.getBoundingClientRect().top <= edge);
      setActive(current?.id ?? links[0].id);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [links]);

  return (
    <nav ref={nav} aria-label={label} className="demo-nav">
      <div className="page-container">
        {links.map(({ id, label, count }) => (
          <a key={id} href={"#" + id} aria-current={id === active ? "location" : undefined}>
            {label}<span>{count}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
