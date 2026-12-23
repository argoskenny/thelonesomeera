import { siteCopy } from "@/lib/copy";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { aiHubCollections, aiHubDemoCount } from "@/data/ai-hub-demos";
import { localizedMetadata } from "@/lib/copy";

export const generateMetadata = async (): Promise<Metadata> => localizedMetadata({
  title: "AI Hub",
  description: (await siteCopy()).en ? `Compare ${aiHubDemoCount} interface, 3D and game experiments made by different AI models using the same prompts.` : `把相同題目交給不同 AI 模型，直接比較 ${aiHubDemoCount} 個可開啟的介面、3D 與遊戲實驗。`,
  path: "/demo/ai-hub",
  image: {
    path: "/images/demo-og/ai-hub.jpg",
    width: 1200,
    height: 630,
    alt: "AI Hub 模型實驗室",
  },
});

export default async function AiHubPage() {
  const { t } = await siteCopy();
  return (
    <main className="page-container ai-hub-page">
      <Link href="/demo" className="ai-hub-back">
        <ArrowLeft aria-hidden="true" />{t("回到 Demo")}</Link>
      <Link href="/" className="ai-hub-back" style={{ marginInlineStart: "1.5rem" }}>
        <ArrowLeft aria-hidden="true" />{t("回作者官網")}</Link>

      <header className="ai-hub-hero">
        <div className="ai-hub-hero__copy">
          <p className="ai-hub-kicker">AI HUB / MODEL LAB</p>
          <h1>{t("同一個問題，")}<span>{t("不只一種答案。")}</span>
          </h1>
          <p className="ai-hub-lead">{t("這裡不是排行榜，而是一間開放的比較實驗室。把相同提示交給不同模型，直接看它們如何理解介面、空間、互動與遊戲。")}</p>
        </div>

        <dl className="ai-hub-stats" aria-label={t("AI Hub 內容統計")}>
          <div>
            <dt>{t("系列")}</dt>
            <dd>{String(aiHubCollections.length).padStart(2, "0")}</dd>
          </div>
          <div>
            <dt>{t("實驗")}</dt>
            <dd>{aiHubDemoCount}</dd>
          </div>
          <div>
            <dt>{t("形式")}</dt>
            <dd>HTML</dd>
          </div>
        </dl>
      </header>

      <nav className="ai-hub-index" aria-label={t("AI Hub 實驗系列")}>
        <p>CHOOSE A SERIES</p>
        <ol>
          {aiHubCollections.map((collection) => (
            <li key={collection.id}>
              <a href={`#${collection.id}`}>
                <span>{collection.sequence}</span>
                {collection.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="ai-hub-collections">
        {aiHubCollections.map((collection) => (
          <section
            className="ai-hub-collection reveal-section"
            id={collection.id}
            key={collection.id}
          >
            <header className="ai-hub-collection__header">
              <div className="ai-hub-collection__number" aria-hidden="true">
                {collection.sequence}
              </div>
              <div>
                <p>{collection.subtitle}</p>
                <h2>{collection.title}</h2>
              </div>
              <p className="ai-hub-collection__description">
                {t(collection.description)}
              </p>
            </header>

            {collection.prompt ? (
              <details className="ai-hub-prompt">
                <summary>
                  <span>PROMPT</span>
                  <span>{t("查看完整內容")}</span>
                </summary>
                <pre>{collection.prompt}</pre>
              </details>
            ) : null}

            <div className="ai-hub-card-grid">
              {collection.demos.map((demo) => (
                <a
                  className="ai-hub-card"
                  href={demo.href}
                  target="_blank"
                  rel="noreferrer"
                  key={`${collection.id}-${demo.model}`}
                  aria-label={`${collection.title} — ${demo.model}${t("（在新分頁開啟）")}`}
                >
                  <span className="ai-hub-card__status" aria-hidden="true">
                    LIVE
                  </span>
                  <div>
                    <p>{t(demo.description)}</p>
                    <h3>{t(demo.title)}</h3>
                  </div>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
