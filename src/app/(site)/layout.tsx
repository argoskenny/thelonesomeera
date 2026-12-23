import { siteCopy } from "@/lib/copy";
import SiteMotion from "@/components/layout/SiteMotion";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t, en } = await siteCopy();
  return (
    <SiteMotion en={en}>
      <a className="skip-link" href="#main-content">{t("跳到主要內容")}</a>
      <Header />
      <div id="main-content" className="site-content">
        {children}
      </div>
      <Footer />
    </SiteMotion>
  );
}
