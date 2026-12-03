type ProgressBarProps = { value: number };

/** Decorative: the percentage text beside it carries the value. */
export function ProgressBar({ value }: ProgressBarProps) {
  return <progress max={100} value={value} aria-hidden="true" className="progress-bar" />;
}
