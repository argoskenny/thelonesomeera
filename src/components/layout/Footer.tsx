import Link from "next/link";
import { Mail, Rss } from "lucide-react";
import { navigation } from "./navigation";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="page-container site-footer__inner">
        <Link href="/" className="brand">The Lonesome Era</Link>
        <span className="copyright">© {new Date().getFullYear()} The Lonesome Era.</span>
        <nav className="footer-nav" aria-label="頁尾導覽">
          {navigation.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
        <div className="footer-actions">
          <a href="mailto:argoskenny@gmail.com" aria-label="寄信給 The Lonesome Era">
            <Mail aria-hidden="true" />
          </a>
          <a href="/rss.xml" aria-label="訂閱 RSS"><Rss aria-hidden="true" /></a>
        </div>
      </div>
    </footer>
  );
}
