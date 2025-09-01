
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
        <linearGradient id="logo-gradient" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" style={{ stopColor: 'hsl(var(--primary))' }} />
          <stop offset="100%" style={{ stopColor: 'hsl(var(--secondary))' }} />
        </linearGradient>
        <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="1" dy="2" stdDeviation="1.5" floodColor="hsl(var(--primary))" floodOpacity="0.2"/>
        </filter>
      </defs>
      
      <g filter="url(#soft-shadow)">
        <text
          x="0"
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
