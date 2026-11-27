export function LogoMark({ name }: { name: string }) {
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
      {name}
    </span>
  );
}
