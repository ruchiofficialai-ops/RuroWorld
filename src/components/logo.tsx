
'use client';

import * as React from 'react';

export function Logo({ className }: { className?: string }) {

  const handleDownload = () => {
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
    <div onClick={handleDownload} className="cursor-pointer" title="Download Logo">
      <svg
        id="ruroworld-logo-svg"
        width="190"
        height="45"
        viewBox="0 0 190 45"
        className={className}
        xmlns="http://www.w3.org/2000/svg"
        aria-label="RuroWorld Logo"
      >
        <defs>
          <linearGradient id="logo-gradient" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" style={{ stopColor: 'hsl(var(--primary))' }} />
            <stop offset="100%" style={{ stopColor: 'hsl(var(--secondary))' }} />
          </linearGradient>
          <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="1" dy="2" stdDeviation="1.5" floodColor="hsl(var(--primary))" floodOpacity="0.2"/>
          </filter>
        </defs>
        
        <g filter="url(#soft-shadow)">
          {/* Icon representing social (chat bubble) and market (bag handle) */}
          <g transform="translate(0, 2)">
            <path 
              d="M28,11.3333333 C28,5.07413333 22.2533333,0 15,0 C7.74666667,0 2,5.07413333 2,11.3333333 C2,16.8616 5.82666667,21.5794667 11,23.3610667 L11,28 L16.5,23.4917333 C22.5698667,22.5936 28,17.5186667 28,11.3333333 Z"
              fill="url(#logo-gradient)"
            />
            <path 
              d="M21,7.5 L18.5,7.5 C18.5,5.567 16.89,4 15,4 C13.11,4 11.5,5.567 11.5,7.5 L9,7.5 C8.44771525,7.5 8,7.94771525 8,8.5 L8,10 C8,10.5522847 8.44771525,11 9,11 L23,11 C23.5522847,11 24,10.5522847 24,10 L24,8.5 C24,7.94771525 23.5522847,7.5 23,7.5 Z"
              fill="hsl(var(--background))"
              opacity="0.8"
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
