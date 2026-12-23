import { siteCopy } from "@/lib/copy";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import Portal from "@/components/ui/Portal";
import ButtonLink from "@/components/ui/ButtonLink";
import { featuredDemos } from "@/data/demos";

export default async function HomeHero() {
  const { t } = await siteCopy();
  return (
    <Portal
      scene="pass"
      destination={featuredDemos[0].image}
      footer={
        <div className="hero-foot__scroll">
          <a href="#playgrounds"><ArrowDown aria-hidden="true" /> SCROLL TO EXPLORE</a>
          <span>{t("程式、遊戲與創作筆記")}</span>
        </div>
      }
    >
      <div className="home-hero__copy page-container">
        <h1 className="display-title">MAKE THE<br />UNEXPECTED<span>.</span></h1>
        <p>{t("把好奇心，變成可以體驗的世界。")}</p>
        <div className="home-hero__actions">
          <ButtonLink href="/demo">{t("探索 Demo")}</ButtonLink>
          <Link className="text-link" href="/blog">{t("閱讀 Blog")}<ArrowUpRight aria-hidden="true" /></Link>
        </div>
      </div>
    </Portal>
  );
}
