import type { Metadata } from "next";
import DemoGallery from "@/components/demo/DemoGallery";
import { createPageMetadata } from "@/lib/site-metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Demo",
  description: "遊戲、互動實驗與小型產品；每一個 Demo 都能直接打開試玩。",
  path: "/demo",
  image: { path: "/images/demo-og/demo.jpg", width: 1200, height: 630, alt: "Demo 作品集" },
});

export default function DemoPage() {
  return (
    <main className="page-main">
      <header className="page-intro page-intro--demo">
        <h1 className="display-title page-container">Play<em>ground</em><span>.</span></h1>
        <p className="page-container">把想法做成可以玩的東西。<br />遊戲、互動實驗與小型產品，直接打開、親手試試。</p>
      </header>
      <DemoGallery />
    </main>
  );
}
