"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { demoCategories, demos } from "@/data/demos";
import DemoCard from "./DemoCard";

const gallery = demos.map((demo, index) => ({
  demo,
  index,
  text: [demo, ...(demo.works ?? [])]
    .flatMap(item => [item.title, item.description, ...item.tags])
    .join(" ").toLowerCase(),
}));
const categories = ["全部", ...demoCategories] as const;

export default function DemoGallery() {
  const [category, setCategory] = useState<(typeof categories)[number]>("全部");
  const [query, setQuery] = useState("");
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = gallery.filter(({ demo, text }) => {
    if (category !== "全部" && category !== demo.category) return false;
    return terms.every((term) => text.includes(term));
  });

  return (
    <section className="page-container demo-gallery" aria-label="所有 Demo">
      <div className="demo-tools">
        <div role="group" aria-label="作品分類" className="demo-categories">
          {categories.map((item) => (
            <button key={item} type="button" aria-pressed={category === item}
              onClick={() => setCategory(item)}>{item}</button>
          ))}
        </div>
        <label className="demo-search">
          <Search aria-hidden="true" />
          <input type="search" value={query} aria-label="搜尋 Demo" placeholder="搜尋 Demo…"
            onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>
      <span className="sr-only" role="status">找到 {matches.length} 件作品</span>
      {matches.length ? (
        <div className="demo-grid">
          {matches.map(({ demo, index }) => (
            <DemoCard key={demo.href} demo={demo} index={index} headingLevel={2} />
          ))}
        </div>
      ) : (
        <div className="empty-results">
          <p>沒有符合條件的作品。</p>
          <button type="button" className="text-link" onClick={() => {
            setCategory("全部");
            setQuery("");
          }}>顯示全部作品</button>
        </div>
      )}
    </section>
  );
}
