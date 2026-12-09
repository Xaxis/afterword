/** The hedera leaf and the name, set like a title page. Never ".diy" in the mark. */
export function Leaf({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
      focusable="false"
    >
      <g transform="rotate(-38 16 16)">
        <path
          d="M16 30.5C14.2 25.6 4 21.4 4 12.8 4 8.2 7.8 5.6 11.4 6.4c2.2.5 3.8 2 4.6 4 .8-2 2.4-3.5 4.6-4C24.2 5.6 28 8.2 28 12.8c0 8.6-10.2 12.8-12 17.7z"
          fill="var(--oxblood)"
        />
        <path d="M16 11.5v15" stroke="var(--paper)" strokeWidth="1.1" strokeLinecap="round" />
        <path
          d="M16 10.4C15.6 6 13.2 2.9 9.2 2.3"
          fill="none"
          stroke="var(--oxblood)"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function Wordmark({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span
      className={`inline-flex items-baseline gap-2 font-serif font-medium text-ink ${
        size === "lg" ? "text-[2.5rem]" : "text-[1.625rem]"
      }`}
      style={{ fontVariationSettings: '"opsz" 48' }}
    >
      <Leaf className={size === "lg" ? "h-10 w-10 translate-y-2" : "h-7 w-7 translate-y-1.5"} />
      Afterword
    </span>
  );
}
