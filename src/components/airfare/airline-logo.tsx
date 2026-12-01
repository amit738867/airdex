'use client';

import React, { useState } from 'react';
import Image from 'next/image';

interface AirlineLogoProps {
  airlineCode: string;
  airlineName: string;
  className?: string;
  size?: number;
}

// Airlines with official transparent vector SVGs from airline brand kit
const OFFICIAL_SVGS = new Set(['6E', 'AI', 'SG', 'UK', 'IX']);

export function AirlineLogo({
  airlineCode,
  airlineName,
  className = '',
  size = 42,
}: AirlineLogoProps) {
  const code = (airlineCode || '').toUpperCase().trim();
  const [imgError, setImgError] = useState(false);

  // Use official transparent SVG if available, else transparent PNG
  const logoSrc = OFFICIAL_SVGS.has(code)
    ? `/airlines/${code}.svg`
    : `/airlines/${code}.png`;

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 flex items-center justify-center bg-transparent ${className}`}
      title={airlineName || code}
    >
      {!imgError ? (
        <Image
          src={logoSrc}
          alt={airlineName || `${code} logo`}
          width={size * 2}
          height={size * 2}
          onError={() => setImgError(true)}
          className="w-full h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.06)] transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <span className="font-display font-black text-sm text-foreground">
          {code.slice(0, 2)}
        </span>
      )}
    </div>
  );
}
