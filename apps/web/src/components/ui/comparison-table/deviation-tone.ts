/** The colour of a Δ, by the value it shows: one that reads 0.0 is muted. */
export function deviationTone(value: number): string {
  if (value >= 0.05) return 'text-info';
  if (value <= -0.05) return 'text-warning-text';
  return 'text-muted-foreground group-hover:text-foreground';
}
