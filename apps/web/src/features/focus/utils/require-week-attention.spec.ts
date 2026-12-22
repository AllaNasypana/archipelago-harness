// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { getWeekAttention } from '@/lib/api/get-week-attention';
import { weekAttention } from '@/test/fixtures/week-attention';
import { requireWeekAttention } from './require-week-attention';

vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/get-week-attention', () => ({ getWeekAttention: vi.fn() }));

const read = vi.mocked(getWeekAttention);
const failure = (status: number, code: string) => ({
  ok: false as const,
  status,
  error: { code },
});

beforeEach(() => {
  read.mockReset().mockResolvedValue({ ok: true, data: weekAttention() });
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (code.startsWith('session_')) throw new Error('NEXT_REDIRECT');
    });
});

describe('requireWeekAttention (US-06-11-web AC-6)', () => {
  it('reads the attention of the week and returns it (AC-6)', async () => {
    expect(await requireWeekAttention('en', '2026-11-23')).toEqual(weekAttention());
    expect(read).toHaveBeenCalledExactlyOnceWith('2026-11-23');
    expect(redirectIfSessionEnded).not.toHaveBeenCalled();
  });

  it.each(['session_invalid', 'session_expired'])(
    'runs the session redirect for %s (AC-6)',
    async (code) => {
      read.mockResolvedValue(failure(401, code));

      await expect(requireWeekAttention('uk', '2026-11-23')).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
    },
  );

  it.each([
    ['500', failure(500, 'unexpected')],
    ['400', failure(400, 'validation_failed')],
  ])('answers null, the Load error, for a %s read (AC-6)', async (_name, result) => {
    read.mockResolvedValue(result);

    expect(await requireWeekAttention('en', '2026-11-23')).toBeNull();
  });
});
