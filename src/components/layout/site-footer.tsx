'use client';

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";

import { Brand } from "@/components/layout/brand";
import { Container } from "@/components/layout/container";
import { DataFreshness } from "@/components/ui/data-freshness";
import { mainNav, secondaryNav } from "@/lib/site";

export function SiteFooter() {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  // Hide the footer completely on the homepage (image 1 request)
  if (pathname === "/") {
    return null;
  }

  return (
    <footer className="border-t border-border bg-surface">
      <Container className="py-12">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-md">
            <Brand markClassName="size-9 rounded-xl" />
            <p className="mt-4 text-sm leading-7 text-muted">
              Independent airfare intelligence for travelers. AIRDEX puts observed airfares in transparent historical context without fabricated predictions or misleading booking claims.
            </p>
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 text-xs text-muted">
              <a
                href="mailto:support@airdex.travel"
                className="inline-flex items-center gap-1.5 hover:text-primary transition-colors"
                title="Email Support"
              >
                <Mail className="size-3.5 text-primary" />
                <span>support@airdex.travel</span>
              </a>
              <a
                href="tel:+911800123456"
                className="inline-flex items-center gap-1.5 hover:text-primary transition-colors"
                title="Call Helpline"
              >
                <Phone className="size-3.5 text-primary" />
                <span>+91 1800 123 456 (24/7)</span>
              </a>
            </div>
          </div>

          <div className="flex flex-wrap gap-12">
            <nav aria-label="Explore Navigation">
              <p className="text-[9px] font-black tracking-[0.2em] text-subtle uppercase">
                Explore
              </p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {mainNav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-xs font-semibold text-muted transition-colors hover:text-primary"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Settings Navigation">
              <p className="text-[9px] font-black tracking-[0.2em] text-subtle uppercase">
                Trust & Settings
              </p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {secondaryNav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-xs font-semibold text-muted transition-colors hover:text-primary"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-center">
          <p className="text-[11px] font-medium text-subtle">
            &copy; {currentYear} AIRDEX. Built for fare clarity, not fare hype.
          </p>
          <DataFreshness />
        </div>
      </Container>
    </footer>
  );
}
