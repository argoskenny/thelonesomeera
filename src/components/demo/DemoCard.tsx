import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Demo } from "@/data/demos";

type DemoCardProps = {
  demo: Demo;
  index: number;
  headingLevel?: 2 | 3;
};

export default function DemoCard({
  demo,
  index,
  headingLevel = 3,
}: DemoCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const content = (
    <>
      <div className="demo-card__media">
        <Image
          src={demo.image}
          alt={`${demo.title} 預覽`}
          fill
          loading={index < 3 && headingLevel === 2 ? "eager" : "lazy"}
          sizes="(max-width: 680px) 92vw, (max-width: 1000px) 45vw, (max-width: 1828px) 30vw, 536px"
          style={{ objectPosition: demo.imagePosition }}
        />
      </div>
      <div className="demo-card__body">
        <div className="demo-card__title-row">
          <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <Heading>{demo.title}</Heading>
          <ArrowUpRight aria-hidden="true" />
        </div>
        <p>{demo.description}</p>
        <ul className="tag-list" aria-label="使用技術">
          {demo.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      </div>
    </>
  );

  if (demo.external === false) {
    return (
      <Link href={demo.href} className="demo-card" aria-label={demo.title}>
        {content}
      </Link>
    );
  }

  return (
    <a
      href={demo.href}
      className="demo-card"
      target="_blank"
      rel="noreferrer"
      aria-label={`${demo.title}（在新分頁開啟）`}
    >
      {content}
    </a>
  );
}
