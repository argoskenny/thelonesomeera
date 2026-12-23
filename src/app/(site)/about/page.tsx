import { siteCopy } from "@/lib/copy";
import Portal from "@/components/ui/Portal";
import type { Metadata } from "next";
import { ArrowRight, Mail } from "lucide-react";
import { localizedMetadata } from "@/lib/copy";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({
  title: "關於林中一",
  description: "林中一，資深全端工程師，擁有逾 13 年軟體開發經驗。認識我在 The Weekend Club、巴哈姆特與自由電子報的工作，以及企業 AI 導入經驗。",
  path: "/about",
});

const experience = [
  ["2024 – 至今", "The Weekend Club", "ZIMA Inc. 全端工程師", "開發與維護 iOS、Android、Web 和管理後台。"],
  ["2018 – 2024", "巴哈姆特", "iOS 工程師", "與跨部門團隊翻新 App，推動模組化，改善產品穩定性。"],
  ["2017 – 2018", "第一美卡", "iOS 工程師", "開發 iOS App，整合硬體裝置。"],
  ["2014 – 2017", "自由電子報", "後端與 iOS 工程師", "開發新聞 App、後端 API 和網站系統。"],
  ["2013 – 2014", "數字科技・出任務", "後端工程師", "開發出任務平台的後端功能。"],
];

export default async function AboutPage() {
  const { t } = await siteCopy();
  return (
    <main>
      <Portal scene="spire">
        <header className="page-container page-intro">
          <h1 className="display-title">Kenny Lin<span>.</span></h1>
          <p className="about-tagline">{t("資深全端工程師｜逾 13 年軟體開發經驗")}</p>
          <p>{t("我從後端開發起步，曾在自由電子報開發新聞 App，也參與巴哈姆特的 App 翻新。現在我在 The Weekend Club 負責手機 App、網站與管理後台。")}</p>
        </header>
      </Portal>

      <section className="manifesto page-container reveal-section">
        <div className="section-label">
          <span>{t("企業 AI 導入")}</span>
          <span>／ AI</span>
        </div>
        <div className="manifesto__content">
          <blockquote>{t("團隊每天重複做的事，哪些可以交給 AI？")}</blockquote>
          <p>{t("我會和團隊一起盤點日常工作，選出適合交給 AI 的步驟，再設定 AI 員工、串接既有系統。我們也會約定哪些結果需要人工複核，用實際案件檢驗成效。")}</p>
        </div>
      </section>

      <section className="about-list page-container reveal-section">
        <div className="section-label">
          <span>{t("工作經歷")}</span>
          <span>／ CAREER</span>
        </div>
        <div>
          {experience.map(([years, company, role, description]) => (
            <article className="practice-row" key={t(company)}>
              <ArrowRight aria-hidden="true" />
              <h2>{t(company)}</h2>
              <p>{t(years)} · {t(role)}<br />{t(description)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="contact-row page-container reveal-section">
        <div className="section-label">
          <span>{t("聯絡我")}</span>
          <span>／ CONTACT</span>
        </div>
        <a
          href="https://forms.gle/ehkQSPCS9AAaCJ5H6"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Mail aria-hidden="true" />
          <span>{t("合作、交流或任何想法，歡迎來信")}</span>
          <strong>{t("Google 聯絡表單")}</strong>
          <ArrowRight aria-hidden="true" />
        </a>
      </section>
    </main>
  );
}
