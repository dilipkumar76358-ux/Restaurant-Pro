interface BrandMarkProps {
  className?: string;
}

/**
 * Minimal geometric crest inspired by Deccan arches and pistachio/leaf symmetry.
 */
export function BrandMark({ className = "h-10 w-10" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="4"
        y="4"
        width="40"
        height="40"
        rx="20"
        stroke="#C9A45C"
        strokeWidth="1.5"
      />
      <rect
        x="8"
        y="8"
        width="32"
        height="32"
        rx="16"
        stroke="#C9A45C"
        strokeWidth="0.75"
        strokeOpacity="0.55"
      />
      <path
        d="M24 12C19.5 16.5 16 21 16 26.5C16 31.1 19.6 34.5 24 34.5C28.4 34.5 32 31.1 32 26.5C32 21 28.5 16.5 24 12Z"
        stroke="#DFC48C"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M24 17.5V34.5M20 25.5L24 22L28 25.5"
        stroke="#C9A45C"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
