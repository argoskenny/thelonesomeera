import { siteCopy } from "@/lib/copy";
import Portal from "@/components/ui/Portal";
import type { Metadata } from "next";
import BlogRow from "@/components/blog/BlogRow";
import { blogPosts } from "@/data/blog-posts";
import { localizedMetadata } from "@/lib/copy";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({
  title: "Blog",
  description: "關於前端、遊戲、產品與那些值得慢慢想的細節。",
  path: "/blog",
});

export default async function BlogPage() {
  const { t } = await siteCopy();
  return (
    <main>
      <Portal scene="tide">
        <header className="page-container page-intro">
          <h1 className="display-title">FIELD<br />NOTES<span>.</span></h1>
          <p>{t("寫給未來的自己。")}<br />{t("關於前端、遊戲、產品與那些值得慢慢想的細節。")}</p>
        </header>
      </Portal>

      <section className="blog-index page-container" aria-label={t("文章列表")}>
        <div className="blog-index__head" aria-hidden="true">
          <span>{t("文章標題")}</span>
          <span>{t("分類")}</span>
          <span>{t("日期")}</span>
          <span>{t("閱讀時間")}</span>
        </div>
        <div className="blog-list">
          {blogPosts.map((post) => (
            <BlogRow key={post.slug} post={post} headingLevel={2} />
          ))}
        </div>
      </section>
    </main>
  );
}
