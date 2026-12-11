import { DURATION_ERROR_KEY } from '../constants';
import { toErrorKey } from './to-error-key';

describe('toErrorKey', () => {
  it('maps Hours and Minutes to the Duration key and keeps the other fields', () => {
    expect(toErrorKey('hours')).toBe(DURATION_ERROR_KEY);
    expect(toErrorKey('minutes')).toBe(DURATION_ERROR_KEY);
    expect(toErrorKey('goalId')).toBe('goalId');
    expect(toErrorKey('note')).toBe('note');
  });
});
