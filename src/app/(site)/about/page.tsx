import { siteCopy } from "@/lib/copy";
import Portal from "@/components/ui/Portal";
import type { Metadata } from "next";
import { ArrowRight, Mail } from "lucide-react";
import { localizedMetadata } from "@/lib/copy";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({
  title: "關於林中一",
  description: "林中一，資深全端工程師，擁有逾 13 年軟體開發經驗，專長涵蓋手機 App、網站、後端系統與企業 AI 導入。",
  path: "/about",
});

export default async function AboutPage() {
  const { t } = await siteCopy();
  return (
    <main>
      <Portal scene="spire">
        <header className="page-container page-intro">
          <h1 className="display-title">Kenny Lin<span>.</span></h1>
          <p className="about-tagline">{t("資深全端工程師｜逾 13 年軟體開發經驗")}</p>
          <p>{t("我從後端開發起步，後來也開始寫手機 App。現在我負責開發與維護 iOS 和 Android App、網站與管理後台。")}</p>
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
