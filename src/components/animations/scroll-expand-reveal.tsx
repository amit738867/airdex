'use client';

import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import { SwirlBackground } from './swirl-background';

interface ScrollExpandRevealProps {
  title?: string;
  subtitle?: string;
  scrollHint?: string;
  children: ReactNode;
  className?: string;
}

export function ScrollExpandReveal({
  title = "PLAN YOUR JOURNEY",
  subtitle = "Explore domestic flights with verified airfare intelligence and predictive price history.",
  scrollHint = "SCROLL TO SEARCH",
  children,
  className = "",
}: ScrollExpandRevealProps) {
  const [progress, setProgress] = useState(0);
  const targetProgress = useRef(0);
  const animFrameRef = useRef<number>(0);
  const isRevealedRef = useRef(false);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const delta = e.deltaY;
      const step = delta > 0 ? Math.min(delta * 0.0022, 0.18) : Math.max(delta * 0.0022, -0.18);
      targetProgress.current = Math.min(Math.max(targetProgress.current + step, 0), 1);
    };

    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY;
    };
    const handleTouchMove = (e: TouchEvent) => {
      const touchY = e.touches[0].clientY;
      const delta = touchStartY - touchY;
      touchStartY = touchY;
      const step = delta * 0.005;
      targetProgress.current = Math.min(Math.max(targetProgress.current + step, 0), 1);
    };

    const loop = () => {
      setProgress((prev) => {
        const diff = targetProgress.current - prev;
        const next = Math.abs(diff) < 0.001 ? targetProgress.current : prev + diff * 0.12;

        const isRev = next > 0.45;
        if (isRev !== isRevealedRef.current) {
          isRevealedRef.current = isRev;
          queueMicrotask(() => {
            window.dispatchEvent(
              new CustomEvent("airdex-header-reveal", { detail: { revealed: isRev } })
            );
          });
        }

        return next;
      });
      animFrameRef.current = requestAnimationFrame(loop);
    };
    animFrameRef.current = requestAnimationFrame(loop);

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Plane animation calculations on scroll:
  // Starts at scale 1.0 (dead center), zooms in on scroll, and fades away
  const planeScale = 1.0 + progress * 4.2;
  const planeOpacity = Math.max(0, 1 - progress * 1.6); // fades away completely as it zooms past

  // Headline scaling:
  // At rest (progress = 0): 1.0x
  // After reveal (progress = 1): 1.15x
  const headlineScale = 1.0 + progress * 0.15;

  // In the before reveal stage (progress = 0):
  // Headline is positioned comfortably above the cockpit (-14vh on mobile, -18vh on desktop)
  const headlineShiftY = (1 - progress) * -16;

  // Subtitle only shown in after-reveal (opacity fades in from 0 -> 1 as progress increases)
  const subtitleOpacity = Math.min(Math.max((progress - 0.4) / 0.5, 0), 1);

  // Search Bar and content reveal:
  const contentOpacity = Math.min(Math.max((progress - 0.3) / 0.55, 0), 1);
  const contentY = Math.max(0, (1 - progress) * 20);

  // Scroll cue hint fades out quickly upon scrolling
  const hintOpacity = Math.max(0, 1 - progress * 3.5);

  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none flex flex-col justify-center items-center ${className}`}
    >
      {/* ── Blurred Animated Swirl Background ── */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <SwirlBackground />
        <div className="absolute inset-0 backdrop-blur-[36px] bg-white/35 pointer-events-none" />
      </div>

      {/* ── Soft Pearl Glow Stage Backdrop when revealed ── */}
      <div
        style={{
          opacity: progress,
          transition: "opacity 400ms ease",
        }}
        className="pointer-events-none absolute inset-0 bg-white/70 backdrop-blur-2xl z-10"
      />

      {/* ── Jet Aircraft Front View ── */}
      <div
        style={{
          transform: `translate3d(-50%, calc(-50% + 15px), 0) scale(${planeScale})`,
          opacity: planeOpacity,
          transformOrigin: 'center center',
          willChange: 'transform, opacity',
          pointerEvents: planeOpacity < 0.1 ? 'none' : 'auto',
        }}
        className="absolute left-1/2 top-1/2 z-15 w-[85vw] max-w-4xl flex items-center justify-center filter drop-shadow-[0_30px_60px_rgba(0,0,0,0.45)]"
      >
        <Image
          src="/plane-front.webp"
          alt="Jet Plane Front View"
          width={900}
          height={380}
          priority
          className="w-full h-auto object-contain select-none pointer-events-none"
        />
      </div>

      {/* ── "SCROLL TO SEARCH" CUE: Placed JUST BELOW THE PLANE with transparent background ── */}
      <div
        style={{
          opacity: hintOpacity,
          pointerEvents: hintOpacity > 0.1 ? 'auto' : 'none',
          transform: `translate3d(-50%, calc(-50% + min(220px, 24vh) + ${progress * -16}px), 0)`,
          height: hintOpacity <= 0 ? 0 : 'auto',
        }}
        onClick={() => {
          targetProgress.current = 1;
        }}
        className="absolute left-1/2 top-1/2 z-25 flex flex-col items-center gap-1 text-slate-800 hover:text-primary transition-all duration-300 pointer-events-auto cursor-pointer drop-shadow-sm select-none"
      >
        <span className="text-[10px] sm:text-[11px] font-black tracking-[0.24em] uppercase">
          {scrollHint}
        </span>
        <ChevronDown className="size-4 animate-bounce text-primary" />
      </div>

      {/* ── HERO HEADLINE & AFTER-REVEAL HERO SECTION: Perfectly positioned above search card ── */}
      <div
        style={{
          transform: `translate3d(-50%, calc(-50% + ${headlineShiftY}vh - ${progress * 155}px), 0) scale(${headlineScale})`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
        className="absolute left-1/2 top-1/2 z-25 flex flex-col items-center justify-center text-center w-[92%] sm:w-[90%] max-w-3xl px-2 sm:px-4 pointer-events-none"
      >
        <h1 className="font-display text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-[-0.04em] sm:tracking-[-0.05em] text-foreground leading-[1] sm:leading-[0.94] drop-shadow-md">
          {title.includes(" ") ? (
            <>
              {title.substring(0, title.lastIndexOf(" "))}
              <br />
              <span className="text-primary tracking-[-0.04em]">
                {title.substring(title.lastIndexOf(" ") + 1)}
              </span>
            </>
          ) : (
            title
          )}
        </h1>

        {/* Subtitle: Hidden before reveal, ONLY shown in after-reveal state */}
        <p
          style={{
            opacity: subtitleOpacity,
            display: subtitleOpacity <= 0.02 ? 'none' : 'block',
          }}
          className="mt-2.5 sm:mt-3.5 max-w-md text-slate-700 font-semibold text-xs sm:text-sm leading-relaxed drop-shadow-sm transition-opacity duration-300"
        >
          {subtitle}
        </p>
      </div>

      {/* ── Revealed Content (Search Bar & Tools): Positioned cleanly below the subtitle ── */}
      <div
        style={{
          opacity: contentOpacity,
          transform: `translate3d(-50%, calc(-50% + 55px + ${contentY}px), 0)`,
          pointerEvents: contentOpacity > 0.4 ? 'auto' : 'none',
          willChange: 'opacity, transform',
        }}
        className="absolute left-1/2 top-1/2 z-30 w-full max-w-4xl px-3 sm:px-8 flex flex-col items-center"
      >
        {children}
      </div>
    </div>
  );
}
