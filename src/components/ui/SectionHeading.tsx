import Link from "next/link";
import { ArrowRight } from "lucide-react";

type SectionHeadingProps = {
  title: [string, string];
  href: string;
  linkLabel: string;
};

export default function SectionHeading({ title, href, linkLabel }: SectionHeadingProps) {
  const [first, last] = title;
  return (
    <div className="section-heading">
      <h2>{first} <em>{last}</em><span>.</span></h2>
      <span className="rule" aria-hidden="true" />
      <Link href={href} className="text-link">
        {linkLabel} <ArrowRight aria-hidden="true" />
      </Link>
    </div>
  );
}
