import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PlaneCursor } from "@/components/ui/plane-cursor";
import { siteConfig } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | Know if that fare is actually low`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    title: `${siteConfig.name} | Fare intelligence`,
    description: siteConfig.description,
    type: "website",
    siteName: siteConfig.name,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${outfit.variable} h-full`}
    >
      <body className="min-h-full">
        <PlaneCursor
          mode="chain"
          maxPoints={6}
          spacing={38}
          followMouseDirection={true}
          randomFloat={true}
          color="#059669"
        >
          <TooltipProvider delayDuration={200}>
            <a
              href="#main-content"
              className="focus-ring sr-only rounded-full bg-surface px-4 py-2 text-xs font-black text-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100]"
            >
              Skip to content
            </a>
            <div className="flex min-h-screen flex-col pb-20 lg:pb-0">
              <SiteHeader />
              <div className="flex-1">{children}</div>
              <MobileBottomNav />
            </div>
          </TooltipProvider>
        </PlaneCursor>
      </body>
    </html>
  );
}
