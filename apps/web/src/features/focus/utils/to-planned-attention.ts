/** A whole-number text becomes an integer; any other text goes as typed for the api to refuse. */
export function toPlannedAttention(text: string): number | string {
  return /^\d+$/.test(text.trim()) ? Number(text.trim()) : text;
}
