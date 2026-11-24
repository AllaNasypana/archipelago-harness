import { vi } from 'vitest';

export interface LogCapture {
  /** Every JSON line written since the capture started or was cleared. */
  entries(): Record<string, unknown>[];
  /** All captured output, for "this text never appears" checks. */
  raw(): string;
  clear(): void;
  restore(): void;
}

/** Spies on stdout and stderr, where `ConsoleLogger` writes. Install it after the module is compiled. */
export function captureLogs(): LogCapture {
  let chunks: string[] = [];
  const record = (chunk: unknown): boolean => {
    chunks.push(String(chunk));
    return true;
  };
  const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(record);
  const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(record);

  return {
    entries: () =>
      chunks
        .join('')
        .split('\n')
        .filter((line) => line.trim().startsWith('{'))
        .flatMap((line) => {
          try {
            return [JSON.parse(line) as Record<string, unknown>];
          } catch {
            return [];
          }
        }),
    raw: () => chunks.join(''),
    clear: () => {
      chunks = [];
    },
    restore: () => {
      stdout.mockRestore();
      stderr.mockRestore();
    },
  };
}
