export function ChristmasHatIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 56"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle warm shadow under brim */}
      <ellipse cx="30" cy="48" rx="20" ry="3.5" fill="#E6DACB" opacity="0.6" />

      {/* Main red velvet cap curving right to a festive droop */}
      <path
        d="M12 40 C13 21 23 11 36 12 C45 13 51 19 52 29 C46 27 42 25 38 28 C37 33 41 37 44 40 Z"
        fill="#C93B35"
        stroke="#9F2722"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Soft velvet highlight fold */}
      <path
        d="M19 35 C21 23 27 17 35 16"
        fill="none"
        stroke="#E4655E"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Cap fold shadow */}
      <path
        d="M39 27 C42 23 47 23 50 28"
        fill="none"
        stroke="#9F2722"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.5"
      />

      {/* Fluffy scalloped white fur trim */}
      <g fill="#FFFDF8" stroke="#DFD3C3" strokeWidth="1.6">
        <circle cx="13" cy="41" r="5.5" />
        <circle cx="20.5" cy="40.5" r="6" />
        <circle cx="29" cy="40.5" r="6.2" />
        <circle cx="37.5" cy="40.5" r="6" />
        <circle cx="44" cy="41" r="5.3" />
      </g>
      <rect
        x="11"
        y="36.5"
        width="34"
        height="8.5"
        rx="4.2"
        fill="#FFFDF8"
      />

      {/* Fluffy white pom-pom */}
      <circle
        cx="52.5"
        cy="30"
        r="6.2"
        fill="#FFFDF8"
        stroke="#DFD3C3"
        strokeWidth="1.6"
      />
      <circle cx="51" cy="28.5" r="2" fill="#FFFFFF" />
    </svg>
  );
}
