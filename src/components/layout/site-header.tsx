'use client';

import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { NavItems } from "@/components/layout/nav-items";
import { MobileNav } from "@/components/layout/mobile-nav";

export function SiteHeader() {
  const pathname = usePathname();

  // Hide completely on the home screen
  if (pathname === "/") {
    return null;
  }

  return (
    <div className="fixed top-5 left-0 right-0 z-50 flex justify-center pointer-events-none px-4">
      <nav
        aria-label="Primary"
        className="pointer-events-auto flex items-center gap-1 rounded-full border border-black/[0.08] bg-white/80 p-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.06)] backdrop-blur-xl transition-all"
      >
        <Suspense fallback={<span className="h-9 w-24" aria-hidden="true" />}>
          <NavItems />
        </Suspense>
        <div className="lg:hidden pl-1 border-l border-slate-200">
          <MobileNav />
        </div>
      </nav>
    </div>
  );
}
