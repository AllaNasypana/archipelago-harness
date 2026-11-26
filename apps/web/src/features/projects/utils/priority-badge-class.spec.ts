import { priorityBadgeClass } from './priority-badge-class';

describe('priorityBadgeClass', () => {
  it.each([
    ['P1', 'badge-accent'],
    ['P2', 'badge-warning'],
    ['P3', 'badge-neutral'],
  ] as const)('maps %s to %s (AC-1)', (priority, expected) => {
    expect(priorityBadgeClass(priority)).toBe(expected);
  });
});
