
'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {

  const handleDownload = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const svgElement = document.getElementById('ruroworld-logo-svg');
    if (svgElement) {
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgElement);
      const blob = new Blob([svgString], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ruroworld_logo.svg";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div onDoubleClick={handleDownload} className="cursor-pointer" title="Double-click to Download Logo">
       <svg
        id="ruroworld-logo-svg"
        width="190"
        height="45"
        viewBox="0 0 190 45"
        className={cn('w-auto', className)}
        xmlns="http://www.w3.org/2000/svg"
        aria-label="RuroWorld Logo"
      >
        <defs>
          <linearGradient id="logo-gradient" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" style={{ stopColor: 'hsl(var(--secondary))' }} />
            <stop offset="100%" style={{ stopColor: 'hsl(var(--primary))' }} />
          </linearGradient>
          <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="1" dy="2" stdDeviation="1.5" floodColor="hsl(var(--primary))" floodOpacity="0.2"/>
          </filter>
        </defs>
        
        <g filter="url(#soft-shadow)">
          {/* Icon with bird */}
          <g transform="translate(0, 2)">
              <path 
                d="M28,11.3333333 C28,5.07413333 22.2533333,0 15,0 C7.74666667,0 2,5.07413333 2,11.3333333 C2,16.8616 5.82666667,21.5794667 11,23.3610667 L11,28 L16.5,23.4917333 C22.5698667,22.5936 28,17.5186667 28,11.3333333 Z"
                fill="url(#logo-gradient)"
              />
              <path
                d="M19.83,8.3c-0.1-0.6-0.7-1-1.3-0.9c-2.3,0.5-4.8,0.7-7.3,0.7c-0.6,0-1-0.4-1-1c0-0.6,0.4-1,1-1c2.9,0,5.7-0.3,8.2-0.8c1.2-0.3,2.4,0.7,2.6,1.9c0.2,1.2-0.7,2.4-1.9,2.6c-2.8,0.6-5.8,0.9-8.8,0.9c-0.6,0-1-0.4-1-1s0.4-1,1-1c2.6,0,5.1-0.2,7.5-0.7C19.43,8.8,19.93,8.5,19.83,8.3z M15.5,14.5c0,0.8-0.7,1.5-1.5,1.5s-1.5-0.7-1.5-1.5s0.7-1.5,1.5-1.5S15.5,13.7,15.5,14.5z"
                fill="hsl(var(--background))"
                transform="translate(-1, 2)"
              />
          </g>

          {/* Text Part */}
          <text
            x="38"
            y="28"
            fontFamily="Poppins, sans-serif"
            fontSize="28"
            fontWeight="700"
            fill="url(#logo-gradient)"
            letterSpacing="-1"
          >
            Ruro
            <tspan fill="hsl(var(--foreground))">World</tspan>
          </text>
        </g>
      </svg>
    </div>
  );
}
