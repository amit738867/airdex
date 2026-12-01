import Link from "next/link";
import { PlaneTakeoff, Compass, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "404 - Page Not Found",
  description: "The page you requested could not be found on AIRDEX.",
};

export default function NotFound() {
  return (
    <main id="main-content" className="relative min-h-[calc(100vh-140px)] flex items-center justify-center px-5 py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_35%,rgba(5,150,105,0.06),transparent_60%)]"
      />

      <div className="relative text-center max-w-lg mx-auto">
        <span className="flex size-16 items-center justify-center rounded-3xl border border-black/[0.06] bg-primary-soft text-primary mx-auto mb-6 shadow-sm">
          <PlaneTakeoff className="size-8" />
        </span>

        <p className="text-[11px] font-black tracking-[0.24em] text-primary uppercase mb-2">
          Flight Off Course · 404
        </p>

        <h1 className="font-display text-5xl sm:text-6xl font-black tracking-[-0.05em] text-foreground mb-4">
          Route Not Found
        </h1>

        <p className="text-slate-500 text-sm sm:text-base leading-relaxed mb-8">
          The page or route you are looking for does not exist or may have moved. Return to search to check real-time airfares.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/">
            <Button variant="secondary" className="gap-2 rounded-full px-5">
              <Home className="size-4" />
              Back Home
            </Button>
          </Link>
          <Link href="/search">
            <Button variant="primary" className="gap-2 rounded-full px-5">
              <Compass className="size-4" />
              Flight Search
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}

