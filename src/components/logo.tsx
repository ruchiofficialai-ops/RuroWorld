export function Logo({ className }: { className?: string }) {
  return (
    <svg
      width="160"
      height="40"
      viewBox="0 0 160 40"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'hsl(var(--accent))', stopOpacity: 1 }} />
        </linearGradient>
      </defs>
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
    </svg>
  );
}
