import type { VerifyViewer } from '../types';
import { readVerifyViewer } from '../utils/read-verify-viewer';
import { VerifyEmail } from './verify-email';
import { VerifyEmailGate } from './verify-email-gate';

vi.mock('../utils/read-verify-viewer', () => ({ readVerifyViewer: vi.fn() }));
vi.mock('./verify-email', () => ({ VerifyEmail: () => null }));

const viewer = vi.mocked(readVerifyViewer);

beforeEach(() => viewer.mockReset());

describe('VerifyEmailGate', () => {
  it.each([
    ['signed out', { isSignedIn: false, isEmailVerified: false }],
    ['signed in unverified', { isSignedIn: true, isEmailVerified: false }],
    ['signed in verified', { isSignedIn: true, isEmailVerified: true }],
  ] as [string, VerifyViewer][])(
    'renders VerifyEmail with the query and the viewer, %s (AC-1, AC-4, AC-5)',
    async (_name, value) => {
      viewer.mockResolvedValue(value);
      const query = Promise.resolve({ token: 'abc' });

      const element = await VerifyEmailGate({ query });

      expect(element.type).toBe(VerifyEmail);
      expect(element.props).toEqual({ query, viewer: value });
      expect(element.props.query).toBe(query);
      expect(viewer).toHaveBeenCalledTimes(1);
    },
  );
});
