'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';

type Mode = 'stamp' | 'chain';

interface PlaneCursorProps {
  children?: ReactNode;
  mode?: Mode;
  spacing?: number;
  maxPoints?: number;
  followMouseDirection?: boolean;
  randomFloat?: boolean;
  hideCursor?: boolean;
  color?: string;
  className?: string;
  style?: CSSProperties;
}

interface PathPoint {
  x: number;
  y: number;
  angle: number;
}

// Plane SVG styled to match the new Coral & Ocean Swirl theme
const PLANE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="#ef5350" stroke="#d32f2f" stroke-width="0.5" class="drop-shadow-[0_4px_14px_rgba(239,83,80,0.6)]">
  <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
</svg>
`;

function subscribeNoop() {
  return () => {};
}

function getIsTouchSnapshot() {
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

export function PlaneCursor({
  children,
  mode: _mode = 'chain',
  maxPoints = 6,
  hideCursor = true,
  className = '',
  style
}: PlaneCursorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const planesRef = useRef<HTMLDivElement[]>([]);
  const pointsRef = useRef<PathPoint[]>([]);
  const mouseRef = useRef<{ x: number; y: number; moved: boolean }>({ x: -100, y: -100, moved: false });
  const [isVisible, setIsVisible] = useState(false);
  const isTouchDevice = useSyncExternalStore(subscribeNoop, getIsTouchSnapshot, () => false);

  useEffect(() => {
    if (isTouchDevice) {
      return;
    }

    // Check reduced motion preference
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    // Initialize point history buffer
    pointsRef.current = Array.from({ length: maxPoints * 5 }, () => ({
      x: -100,
      y: -100,
      angle: 0,
    }));

    let rafId: number;
    let lastX = -100;
    let lastY = -100;

    const handlePointerMove = (e: MouseEvent) => {
      const x = e.clientX;
      const y = e.clientY;

      if (!mouseRef.current.moved) {
        mouseRef.current.moved = true;
        setIsVisible(true);
        // Pre-fill history so planes don't jump from top-left
        pointsRef.current = pointsRef.current.map(() => ({ x, y, angle: 0 }));
      }

      mouseRef.current.x = x;
      mouseRef.current.y = y;
    };

    const handlePointerLeave = () => {
      setIsVisible(false);
    };

    const handlePointerEnter = () => {
      setIsVisible(true);
    };

    // Animation Loop using requestAnimationFrame for continuous, buttery-smooth tracking
    const loop = () => {
      const { x, y } = mouseRef.current;

      // Calculate travel direction angle (offset by 90deg because plane points up)
      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.hypot(dx, dy);

      let currentAngle = pointsRef.current[0]?.angle || 0;
      if (dist > 1.5) {
        currentAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      }

      lastX = x;
      lastY = y;

      // Shift path points
      pointsRef.current.unshift({ x, y, angle: currentAngle });
      if (pointsRef.current.length > maxPoints * 5) {
        pointsRef.current.pop();
      }

      // Update plane elements positions
      planesRef.current.forEach((plane, i) => {
        if (!plane) return;

        // Space planes along the movement history trail
        const historyIndex = Math.min(i * 3, pointsRef.current.length - 1);
        const point = pointsRef.current[historyIndex] || { x, y, angle: currentAngle };

        // Lead plane is sharp and opaque; trailing planes get smaller and fade out smoothly
        const scale = i === 0 ? 1 : Math.max(0.4, 1 - i * 0.12);
        const opacity = i === 0 ? 1 : Math.max(0.15, 0.85 - i * 0.14);

        plane.style.transform = `translate3d(${point.x - 15}px, ${point.y - 15}px, 0) rotate(${point.angle}deg) scale(${scale})`;
        plane.style.opacity = mouseRef.current.moved ? String(opacity) : '0';
      });

      rafId = requestAnimationFrame(loop);
    };

    // Add cursor-planes class to body to enforce cursor: none !important globally on all elements
    if (hideCursor) {
      document.body.classList.add('cursor-planes');
    }

    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    window.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('mouseenter', handlePointerEnter);

    rafId = requestAnimationFrame(loop);

    return () => {
      if (hideCursor) {
        document.body.classList.remove('cursor-planes');
      }
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('mouseenter', handlePointerEnter);
      cancelAnimationFrame(rafId);
    };
  }, [isTouchDevice, maxPoints, hideCursor]);

  if (isTouchDevice) {
    return <>{children}</>;
  }

  return (
    <div
      ref={containerRef}
      className={`relative min-h-full w-full ${hideCursor ? '!cursor-none [&_*]:!cursor-none' : ''} ${className}`.trim()}
      style={style}
    >
      {children}

      {/* Floating Plane Cursor Elements attached to viewport */}
      <div
        className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden select-none"
        aria-hidden="true"
        style={{ display: isVisible ? 'block' : 'none' }}
      >
        {Array.from({ length: maxPoints }).map((_, idx) => (
          <div
            key={idx}
            ref={(el) => {
              if (el) planesRef.current[idx] = el;
            }}
            className="absolute left-0 top-0 will-change-transform"
            style={{
              transition: idx === 0 ? 'none' : 'opacity 200ms ease',
            }}
            dangerouslySetInnerHTML={{ __html: PLANE_SVG }}
          />
        ))}
      </div>
    </div>
  );
}
