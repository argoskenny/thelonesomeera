import { siteCopy } from "@/lib/copy";
import BlogRow from "@/components/blog/BlogRow";
import SectionHeading from "@/components/ui/SectionHeading";
import { blogPosts } from "@/data/blog-posts";

export default async function LatestPosts() {
  const { t } = await siteCopy();
  return (
    <section className="home-section page-container reveal-section">
      <SectionHeading title="Field notes" href="/blog" linkLabel={t("前往 Blog")} />
      <div className="blog-list blog-list--home">
        {blogPosts.slice(0, 3).map((post) => (
          <BlogRow key={post.slug} post={post} compact />
        ))}
      </div>
    </section>
  );
}
