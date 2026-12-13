import type { Metadata, Viewport } from "next";
import Link from "next/link";

import { AtlasMark, ExternalMark } from "@/components/marks";

import "./globals.css";

export const metadata: Metadata = {
  title: "Research Atlas",
  description: "Turn a machine-learning topic into an evidence-backed research landscape.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "Research Atlas",
    description: "Discover, rerank, extract, and map a machine-learning research field.",
    images: [{ url: "/research-atlas-social.png", width: 1200, height: 630 }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Research Atlas",
    description: "An evidence-backed reading map for machine-learning research.",
    images: ["/research-atlas-social.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f3f1ea",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link
          as="font"
          crossOrigin="anonymous"
          href="/fonts/archivo-latin.woff2"
          rel="preload"
          type="font/woff2"
        />
        <link
          as="font"
          crossOrigin="anonymous"
          href="/fonts/source-serif-4-latin.woff2"
          rel="preload"
          type="font/woff2"
        />
      </head>
      <body>
        <a className="skipLink" href="#content">Skip to content</a>
        <header className="runningHead">
          <Link className="brand" href="/" aria-label="Research Atlas home">
            <AtlasMark />
            Research Atlas
          </Link>
          <nav aria-label="Main">
            <Link href="/">New search</Link>
            <a href="https://github.com/RyGuy108/research-atlas" target="_blank" rel="noreferrer">
              Source <ExternalMark />
              <span className="visuallyHidden"> (opens in a new tab)</span>
            </a>
          </nav>
        </header>
        <main id="content">{children}</main>
        <footer className="runningFoot">
          <span>Research Atlas</span>
          <span>Open source under the MIT license</span>
        </footer>
      </body>
    </html>
  );
}
