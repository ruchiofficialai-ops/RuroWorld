
export function Logo({ className }: { className?: string }) {
  return (
    <svg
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
            d="M32 15C32 6.71573 24.8366 0 16 0C7.16344 0 0 6.71573 0 15C0 22.3324 4.93782 28.4355 11.5 30.5841V38L18.5 30.8C25.9299 29.5441 32 22.8943 32 15Z" 
            fill="url(#logo-gradient)"
          />
           <path 
            d="M23 8H19C19 5.23858 16.7614 3 14 3C11.2386 3 9 5.23858 9 8H5C4.44772 8 4 8.44772 4 9V11C4 11.5523 4.44772 12 5 12H27C27.5523 12 28 11.5523 28 11V9C28 8.44772 27.5523 8 27 8H23Z"
            fill="hsl(var(--background))"
            opacity="0.8"
          />
        </g>

        {/* Text Part */}
        <text
          x="40"
          y="32"
          fontFamily="Poppins, sans-serif"
          fontSize="32"
          fontWeight="700"
          fill="url(#logo-gradient)"
          letterSpacing="-1"
        >
          Ruro
          <tspan fill="hsl(var(--foreground))">World</tspan>
        </text>
      </g>
    </svg>
  );
}
