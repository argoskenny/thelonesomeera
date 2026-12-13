import ButtonLink from "@/components/ui/ButtonLink";

export default function AboutCallout() {
  return (
    <section className="about-callout">
      <div className="page-container reveal-section">
        <h2>Let’s build a more <em>curious web</em><span>.</span></h2>
        <p>保持好奇，持續創造。在自己的節奏裡，做出意想不到的事。</p>
        <ButtonLink href="/about">關於我</ButtonLink>
      </div>
    </section>
  );
}
