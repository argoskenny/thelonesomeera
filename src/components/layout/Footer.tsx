import { siteCopy } from "@/lib/copy";
import Link from "next/link";
import { ArrowUpRight, Mail, Rss } from "lucide-react";

const footerNavigation = [
  { href: "/", label: "首頁" },
  { href: "/demo", label: "Demo" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
];

export default async function Footer() {
  const { t } = await siteCopy();
  return (
    <footer className="site-footer">
      <Link href="/" className="footer-wordmark">THE LONESOME ERA<ArrowUpRight aria-hidden="true" /></Link>
      <div className="site-footer__inner">
        <div>
          <p className="site-footer__brand">The Lonesome Era</p>
          <p className="site-footer__copyright">
            © {new Date().getFullYear()} The Lonesome Era.
          </p>
          <Link className="site-footer__privacy" href="/about/privacy">{t("隱私權政策")}</Link>
        </div>

        <nav className="footer-nav" aria-label={t("頁尾導覽")}>
          {footerNavigation.map((item) => (
            <Link key={item.href} href={item.href}>
              {t(item.label)}
            </Link>
          ))}
        </nav>

        <div className="footer-actions">
          <a href="mailto:argoskenny@gmail.com" aria-label={t("寄信給 The Lonesome Era")}>
            <Mail aria-hidden="true" />
          </a>
          <a href="/rss.xml" aria-label={t("訂閱 RSS")}>
            <Rss aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
