import { siteCopy } from "@/lib/copy";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export default async function AboutCallout() {
  const { t } = await siteCopy();
  return (
    <section className="about-callout reveal-section">
      <Image src="/images/era/peaks.webp" alt="" fill unoptimized loading="lazy" fetchPriority="low" />
      <div className="page-container">
        <div>
          <h2>Let’s build a <br />more curious web.</h2>
          <p>{t("保持好奇，持續創造。在自己的節奏裡，做出意想不到的事。")}</p>
        </div>
        <Link href="/about" className="text-link">
          <span>{t("關於我")}</span>
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
