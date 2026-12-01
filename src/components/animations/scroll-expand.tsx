'use client';

import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface ScrollExpandProps {
  title?: string;
  subtitle?: string;
  scrollHint?: string;
  startWidth?: number; // % of stage width, default 42
  startHeight?: number; // % of stage height, default 55
  startRadius?: number; // px, default 28
  endRadius?: number; // px, default 0
  scrollMultiplier?: number; // multiplier for track height (e.g. 2.2 = 220vh)
  children: ReactNode;
  className?: string;
}

export function ScrollExpand({
  title = "PLAN YOUR JOURNEY",
  subtitle = "Scroll down to explore flights, pricing intelligence and live routes",
  scrollHint = "SCROLL TO EXPLORE",
  startWidth = 42,
  startHeight = 55,
  startRadius = 32,
  endRadius = 0,
  scrollMultiplier = 2.4,
  children,
  className = "",
}: ScrollExpandProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (!containerRef.current) return;
          const rect = containerRef.current.getBoundingClientRect();
          const totalScroll = rect.height - window.innerHeight;
          if (totalScroll <= 0) {
            setProgress(1);
            ticking = false;
            return;
          }

          // Progress from 0 (at top of container) to 1 (when scrolled past expansion threshold)
          const current = Math.min(Math.max(-rect.top / totalScroll, 0), 1);
          setProgress(current);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Compute smooth insets and radiuses for clip-path
  // progress 0 -> inset(topBottom%, leftRight% round startRadius px)
  // progress 1 -> inset(0% 0% round endRadius px)
  const topBottomInset = Math.max(0, ((100 - startHeight) / 2) * (1 - progress));
  const leftRightInset = Math.max(0, ((100 - startWidth) / 2) * (1 - progress));
  const currentRadius = startRadius * (1 - progress) + endRadius * progress;

  // Title lifts and fades as expansion progresses
  const heroTitleOpacity = Math.max(0, 1 - progress * 2.8);
  const heroTitleY = -progress * 60;

  // Content inside the expanding stage fades in smoothly as the frame reaches full width
  const contentOpacity = Math.min(Math.max((progress - 0.28) / 0.55, 0), 1);
  const contentY = Math.max(0, (1 - progress) * 40);

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className}`}
      style={{ height: `${scrollMultiplier * 100}vh` }}
    >
      {/* Pinned Sticky Viewport Stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-center items-center">
        {/* Subtle Pearl Glow Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_35%,rgba(5,150,105,0.08),transparent_70%)]"
        />

        {/* ── Resting State Header: Only "PLAN YOUR JOURNEY" ───────────────── */}
        <div
          style={{
            opacity: heroTitleOpacity,
            transform: `translate3d(0, ${heroTitleY}px, 0)`,
            pointerEvents: heroTitleOpacity < 0.1 ? 'none' : 'auto',
            willChange: 'opacity, transform',
          }}
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center justify-center text-center px-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft/80 px-4 py-1.5 text-[11px] font-black tracking-[0.2em] text-primary uppercase shadow-sm mb-6">
            <span className="size-2 rounded-full bg-primary animate-pulse" />
            AIRDEX FLIGHT INTELLIGENCE
          </span>

          <h1 className="font-display text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-black tracking-[-0.06em] text-foreground leading-[0.92] select-none">
            {title.includes(" ") ? (
              <>
                {title.substring(0, title.lastIndexOf(" "))}
                <br />
                <span className="text-primary tracking-[-0.05em]">
                  {title.substring(title.lastIndexOf(" ") + 1)}
                </span>
              </>
            ) : (
              title
            )}
          </h1>

          <p className="mt-6 max-w-lg text-slate-500 text-base sm:text-lg md:text-xl font-medium leading-relaxed">
            {subtitle}
          </p>

          <div className="mt-10 flex flex-col items-center gap-2 text-slate-400">
            <span className="text-[10px] font-black tracking-[0.22em] uppercase">
              {scrollHint}
            </span>
            <ChevronDown className="size-5 animate-bounce text-primary" />
          </div>
        </div>

        {/* ── Expanding Frame (ReactBits ScrollExpand effect via clip-path) ─── */}
        <div
          style={{
            clipPath: `inset(${topBottomInset}% ${leftRightInset}% ${topBottomInset}% ${leftRightInset}% round ${currentRadius}px)`,
            willChange: 'clip-path',
          }}
          className="absolute inset-0 w-full h-full bg-surface-subtle/80 backdrop-blur-xl border border-black/[0.04] shadow-[0_20px_80px_-20px_rgba(15,23,42,0.12)] flex flex-col justify-center items-center z-10"
        >
          {/* Subtle frame sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_25%,rgba(5,150,105,0.06),transparent_60%)]"
          />

          {/* Children content that smoothly scales into view (Search Bar & tools) */}
          <div
            style={{
              opacity: contentOpacity,
              transform: `translate3d(0, ${contentY}px, 0)`,
              pointerEvents: contentOpacity > 0.4 ? 'auto' : 'none',
              willChange: 'opacity, transform',
            }}
            className="relative w-full max-w-5xl px-5 sm:px-8 py-10 flex flex-col items-center"
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

