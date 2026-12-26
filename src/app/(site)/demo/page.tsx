import type { Metadata } from "next";
import Image from "next/image";
import CategoryNav from "@/components/demo/CategoryNav";
import DemoCard from "@/components/demo/DemoCard";
import Portal from "@/components/ui/Portal";
import { demoGroups } from "@/data/demos";
import { localizedMetadata, siteCopy } from "@/lib/copy";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({
  title: "Demo",
  description: "探索遊戲、互動場景、網站與應用程式，直接在瀏覽器中體驗。",
  path: "/demo",
  image: { path: "/images/demo-og/demo.jpg", width: 1200, height: 630, alt: "Demo 作品集" },
});

export default async function DemoPage() {
  const { t } = await siteCopy();
  const links = demoGroups.map(({ id, category, items }) => ({
    id, label: t(category), count: items.length,
  }));

  return (
    <main className="demo-index">
      <Portal scene="pass">
        <header className="page-container page-intro">
          <h1 className="display-title">PLAY<br />GROUND<span>.</span></h1>
          <p>{t("把想法做成可以玩的東西。")}</p>
        </header>
      </Portal>

      <CategoryNav label={t("Demo 分類")} links={links} />
      <div className="page-container">
        {demoGroups.map(({ id, category, items }, index) => (
          <section key={id} id={id} className="demo-category" aria-labelledby={id + "-title"}>
            <header className="demo-banner">
              <Image src={`/images/demo-categories/${id}.webp`} alt="" fill unoptimized
                loading={index === 0 ? "eager" : "lazy"} />
              <h2 id={id + "-title"}>{t(category)}<span aria-hidden="true">.</span></h2>
            </header>
            <div className="demo-grid">
              {items.map(demo => <DemoCard key={demo.href} demo={demo} showTrailer />)}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
