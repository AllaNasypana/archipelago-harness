/** Only `'1'` means collapsed; a missing or unknown value is expanded. */
export function parseSidebarCollapsed(value: string | undefined): boolean {
  return value === '1';
}
