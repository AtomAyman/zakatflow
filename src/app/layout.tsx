import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import RouteLoader from "@/components/RouteLoader";
import Analytics from "@/components/Analytics";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });
const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || "https://zakatfolio.com"),
  title: {
    default: `${BRAND.name}: ${BRAND.tagline}`,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.positioning,
  applicationName: BRAND.name,
  keywords: ["zakat calculator", "zakat tracker", "nisab", "hawl", "madhab", "islamic finance"],
  openGraph: {
    title: `${BRAND.name}: ${BRAND.tagline}`,
    description: BRAND.positioning,
    siteName: BRAND.name,
    type: "website",
  },
  twitter: { card: "summary_large_image", title: `${BRAND.name}: ${BRAND.tagline}`, description: BRAND.positioning },
};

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
        <Analytics />
      </body>
    </html>
  );
}
