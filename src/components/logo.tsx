export function Logo({ className }: { className?: string }) {
  return (
    <svg
      width="165"
      height="45"
      viewBox="0 0 165 45"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'hsl(var(--accent))', stopOpacity: 1 }} />
        </linearGradient>
        <filter id="drop-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1" />
          <feOffset dx="1" dy="2" result="offsetblur" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.5" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      
      <g filter="url(#drop-shadow)">
        {/* Shadow/Extrusion Layer */}
        <text
          x="1"
          y="31"
          fontFamily="'PT Sans', sans-serif"
          fontSize="32"
          fontWeight="bold"
          fill="rgba(0,0,0,0.4)"
          letterSpacing="-1"
        >
          Ruro<tspan x="76" dy="0">World</tspan>
        </text>

        {/* Main Text Layer */}
        <text
          x="0"
          y="30"
          fontFamily="'PT Sans', sans-serif"
          fontSize="32"
          fontWeight="bold"
          fill="url(#logo-gradient)"
          letterSpacing="-1"
        >
          Ruro
        </text>
        <text
          x="75"
          y="30"
          fontFamily="'PT Sans', sans-serif"
          fontSize="32"
          fontWeight="bold"
          fill="hsl(var(--foreground))"
          letterSpacing="-1"
        >
          World
        </text>
      </g>
    </svg>
  );
}
