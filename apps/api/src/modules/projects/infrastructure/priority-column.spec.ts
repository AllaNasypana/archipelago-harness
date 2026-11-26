import { priorityFromColumn, priorityToColumn } from './priority-column.js';

describe('priority column mapping (D-02-06)', () => {
  it.each([
    ['P1', 1],
    ['P2', 2],
    ['P3', 3],
  ] as const)('maps %s <-> %i (AC-1)', (priority, column) => {
    expect(priorityToColumn(priority)).toBe(column);
    expect(priorityFromColumn(column)).toBe(priority);
  });

  it.each([0, 4])('throws on the unknown column value %i (AC-1)', (column) => {
    expect(priorityFromColumn(1)).toBe('P1');
    expect(() => priorityFromColumn(column)).toThrow();
  });
});
