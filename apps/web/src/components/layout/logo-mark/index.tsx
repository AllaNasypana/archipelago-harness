/**
 * `isCompactBelowXs` keeps only the mark visible below 360 px; the name stays for assistive
 * tech.
 */
export function LogoMark({
  name,
  isCompactBelowXs = false,
}: {
  name: string;
  isCompactBelowXs?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-semibold">
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 32 24"
        fill="currentColor"
        className="h-6 w-8 text-accent-bright"
      >
        <path d="M0 24 11 4l6 10 3-5 12 15z" />
      </svg>
      {isCompactBelowXs ? <span className="sr-only xs:not-sr-only">{name}</span> : name}
    </span>
  );
}
