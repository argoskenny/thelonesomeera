import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function AboutCallout() {
  return (
    <section className="about-callout reveal-section">
      <div className="page-container">
        <div>
          <h2>Let’s build a <br />more curious web.</h2>
          <p>保持好奇，持續創造。在自己的節奏裡，做出意想不到的事。</p>
        </div>
        <Link href="/about" className="text-link">
          <span>關於我</span>
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
