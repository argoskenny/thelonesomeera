import { siteCopy } from "@/lib/copy";
import { ArrowRight } from "lucide-react";
import type { BlogPost } from "@/data/blog-posts";
import { getBlogHref } from "@/data/blog-posts";

type BlogRowProps = {
  post: BlogPost;
  compact?: boolean;
  headingLevel?: 2 | 3;
};

export default async function BlogRow({
  post,
  compact = false,
  headingLevel = 3,
}: BlogRowProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  const { t, en } = await siteCopy();
  return (
    <a
      href={en ? getBlogHref(post.slug).replace(".html", ".en.html") : getBlogHref(post.slug)}
      className={compact ? "blog-row blog-row--compact" : "blog-row"}
    >
      <div className="blog-row__content">
        <Heading>{t(post.title)}</Heading>
        <p>{t(post.excerpt)}</p>
      </div>
      <div className="blog-row__meta">
        <span>{t(post.category)}</span>
        <time dateTime={post.date}>{post.dateLabel}</time>
        {compact ? null : <span>{t(post.readingTime)}</span>}
      </div>
      <ArrowRight className="blog-row__arrow" aria-hidden="true" />
    </a>
  );
}
