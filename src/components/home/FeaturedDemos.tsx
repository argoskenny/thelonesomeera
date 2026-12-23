import { siteCopy } from "@/lib/copy";
import DemoCard from "@/components/demo/DemoCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { featuredDemos } from "@/data/demos";

export default async function FeaturedDemos() {
  const { t } = await siteCopy();
  return (
    <section id="playgrounds" className="home-section page-container">
      <SectionHeading title="Selected playgrounds" href="/demo" linkLabel={t("前往 Demo")} />
      <div className="home-demo-grid">
        {featuredDemos.map((demo, index) => (
          <DemoCard key={t(demo.title)} demo={demo} featured={index === 0} />
        ))}
      </div>
    </section>
  );
}
