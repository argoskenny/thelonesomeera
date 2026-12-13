import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

type ButtonLinkProps = {
  href: string;
  children: React.ReactNode;
};

export default function ButtonLink({
  href,
  children,
}: ButtonLinkProps) {
  return (
    <Link href={href} className="button-link">
      <span>{children}</span>
      <ArrowUpRight aria-hidden="true" />
    </Link>
  );
}
