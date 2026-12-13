import Link from "next/link";
import LongArrow from "./LongArrow";

export default function ButtonLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="button-link">
      <span>{children}</span>
      <LongArrow />
    </Link>
  );
}
