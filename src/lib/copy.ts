import { cache } from "react";
import { headers } from "next/headers";
import english from "../data/english.json";
import { createPageMetadata } from "./site-metadata";

export const siteCopy = cache(async () => {
  const en = (await headers()).get("x-tle-language") === "en";
  const labels: Record<string, string> = english;
  const t = (text: string) => en ? labels[text] ?? text : text;
  return { t, en };
});

export async function localizedMetadata(options: Parameters<typeof createPageMetadata>[0]) {
  const { t, en } = await siteCopy();
  const path = options.path;
  const page = createPageMetadata({
    ...options,
    title: t(options.title),
    description: t(options.description),
    absoluteTitle: options.absoluteTitle && t(options.absoluteTitle),
    image: options.image && { ...options.image, alt: t(options.image.alt) },
    path: en ? path + "?lang=en" : path,
    english: en,
  });
  return {
    ...page,
    keywords: en ? ["Web development", "Games", "Interaction design", "WebGL"] :
      ["前端開發", "遊戲開發", "互動設計", "WebGL", "生活觀察"],
    alternates: { ...page.alternates, languages: { en: path + "?lang=en", "zh-Hant": path + "?lang=zh" } },
  };
}
