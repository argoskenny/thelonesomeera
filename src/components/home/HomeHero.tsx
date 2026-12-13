import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ButtonLink from "@/components/ui/ButtonLink";
import Portal from "@/components/ui/Portal";

export default function HomeHero() {
  return (
    <Portal>
      <div className="hero-copy page-container">
        <h1>Make the <em>Unexpected<span>.</span></em></h1>
        <p>把好奇心，變成可以體驗的世界。</p>
        <div className="hero-actions">
          <ButtonLink href="/demo">探索 Demo</ButtonLink>
          <Link className="text-link" href="/blog">閱讀 Blog <ArrowUpRight aria-hidden="true" /></Link>
        </div>
      </div>
    </Portal>
  );
}
