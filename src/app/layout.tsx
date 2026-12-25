import type { Metadata } from "next";
import {
  DEFAULT_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
} from "@/lib/site-metadata";
import Script from "next/script";
import "./globals.css";
import { siteCopy } from "@/lib/copy";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: SITE_NAME,
    template: `%s｜${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  icons: { icon: "/images/era/mark.svg" },
  alternates: {
    types: {
      "application/rss+xml": "/rss.xml",
    },
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { en } = await siteCopy();
  return (
    <html lang={en ? "en" : "zh-Hant"} data-scroll-behavior="smooth">
      <head>
        <meta name="google-adsense-account" content="ca-pub-7672088727567232" />
        <link rel="preload" href="/fonts/anton-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        {children}
        <Script src="/site-metrics.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
