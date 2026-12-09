import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import RouteLoader from "@/components/RouteLoader";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";
import { SITE } from "@/components/marketing/site";
import { graph, isIndexable, ldJson, organizationLd, websiteLd } from "@/lib/seo";

const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });
const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
});

const indexable = isIndexable();

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${BRAND.name}: ${BRAND.tagline}`,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.positioning,
  applicationName: BRAND.name,
  authors: [{ name: BRAND.name, url: SITE.url }],
  creator: BRAND.name,
  publisher: BRAND.name,
  category: "finance",
  keywords: ["zakat calculator", "zakat tracker", "nisab", "hawl", "madhab", "islamic finance", "zakat on stocks", "zakat on retirement accounts"],
  // Previews and staging are never indexed; production is, with full snippets
  // and large image previews (what search and AI answers quote from).
  robots: indexable
    ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 } }
    : { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: {
    title: `${BRAND.name}: ${BRAND.tagline}`,
    description: BRAND.positioning,
    siteName: BRAND.name,
    type: "website",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: `${BRAND.name}: ${BRAND.tagline}`, description: BRAND.positioning },
  // Ownership tokens from Google Search Console and Bing Webmaster Tools.
  // Set them in Vercel (production only); DNS verification works too.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  alternates: {
    types: { "text/plain": [{ url: "/llms.txt", title: "Zakatfolio for AI assistants" }] },
  },
};

const orgJsonLd = ldJson(graph(organizationLd(), websiteLd()));

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F7F7" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1718" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", sans.variable, display.variable)}>
      <body className="font-sans antialiased bg-background text-foreground min-h-screen">
        <Providers>
          <RouteLoader />
          {children}
        </Providers>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: orgJsonLd }} />
      </body>
    </html>
  );
}
