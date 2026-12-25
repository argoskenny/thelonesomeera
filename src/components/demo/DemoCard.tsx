import { siteCopy } from "@/lib/copy";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import type { Demo } from "@/data/demos";
import trailers from "@/data/demo-trailers.json";
import styles from "./Trailer.module.css";

const byDemo: Record<string, { url: string; seconds: number }> = trailers;

type DemoCardProps = {
  demo: Demo;
  featured?: boolean;
  headingLevel?: 2 | 3;
};

export default async function DemoCard({
  demo,
  featured = false,
  headingLevel = 3,
}: DemoCardProps) {
  const { t, en } = await siteCopy();
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const className = featured ? "demo-card demo-card--featured" : "demo-card";
  const content = (
    <>
      <div className="demo-card__media">
        <Image
          src={demo.image}
          alt={`${t(demo.title)}${t(" 預覽")}`}
          fill
          unoptimized={featured}
          loading={featured ? "eager" : "lazy"}
          sizes={
            featured
              ? "(max-width: 760px) 100vw, 75vw"
              : "(max-width: 760px) 89vw, (max-width: 1824px) 44vw, 800px"
          }
          style={{ objectPosition: demo.imagePosition }}
        />
      </div>
      <div className="demo-card__body">
        <div className="demo-card__title-row">
          <Heading>{t(demo.title)}</Heading>
          <ArrowUpRight aria-hidden="true" />
        </div>
        <p>{t(demo.description)}</p>
        <ul className="tag-list" aria-label={t("使用技術與製作模型")}>
          {demo.tags.map((tag) => (
            <li key={t(tag)}>{t(tag)}</li>
          ))}
          {demo.model && <li>{demo.model}</li>}
        </ul>
      </div>
    </>
  );

  if (demo.external === false) {
    return (
      <Link href={demo.href} className={className} aria-label={t(demo.title)}>
        {content}
      </Link>
    );
  }

  const card = (
    <a
      href={demo.href}
      className={className}
      target="_blank"
      rel="noreferrer"
      aria-label={`${t(demo.title)}${t("（在新分頁開啟）")}`}
    >
      {content}
    </a>
  );
  const trailer = byDemo[demo.href];
  if (!trailer || headingLevel !== 2) return card;

  return (
    <div className={styles.card}>
      {card}
      <a
        className={styles.link}
        href={trailer.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={en ? `Watch the ${trailer.seconds}s trailer for ${t(demo.title)} on YouTube` : `觀看《${t(demo.title)}》${trailer.seconds} 秒宣傳片（另開 YouTube）`}
      >
        <Play size={15} fill="currentColor" aria-hidden="true" />
        {trailer.seconds}{t(" 秒宣傳片")}
      </a>
    </div>
  );
}
