import { deadlineVectors } from '@archipelago/shared/validation-vectors';
import {
  contributionFiltersSchema,
  contributionTotalQuerySchema,
} from './contribution-filters-schema';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const OTHER = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

describe('contributionFiltersSchema (AC-5, AC-7e)', () => {
  it('reads an empty URL as no filter at all, never the shown week (AC-5)', () => {
    expect(Object.keys(contributionFiltersSchema.parse({}))).toEqual([]);
  });

  it('reads four valid values as they are (AC-5)', () => {
    expect(
      contributionFiltersSchema.parse({
        from: '2026-12-01',
        to: '2026-12-09',
        projectId: ID,
        goalId: OTHER,
      }),
    ).toEqual({ from: '2026-12-01', to: '2026-12-09', projectId: ID, goalId: OTHER });
  });

  it.each(['from', 'to'] as const)('accepts every deadlineVectors date as %s', (key) => {
    for (const { value } of deadlineVectors.accept) {
      expect(contributionFiltersSchema.parse({ [key]: value })[key]).toBe(value);
    }
  });

  it.each(['from', 'to'] as const)(
    'drops every rejected deadlineVectors date as %s (AC-7e)',
    (key) => {
      for (const { value, note } of deadlineVectors.reject) {
        expect(contributionFiltersSchema.parse({ [key]: value })[key], note).toBeUndefined();
      }
    },
  );

  it('drops a malformed value only and keeps the others (AC-7e)', () => {
    expect(
      contributionFiltersSchema.parse({ from: '2026-02-30', to: '2026-12-09', projectId: 'abc' }),
    ).toEqual({ to: '2026-12-09' });
  });

  it.each(['goalId', 'projectId'] as const)(
    'lower-cases an upper-case UUID in %s (ADR-005)',
    (key) => {
      expect(contributionFiltersSchema.parse({ [key]: ID.toUpperCase() })[key]).toBe(ID);
    },
  );

  it.each(['', 'abc', '123', `${ID}x`, ID.slice(1), 'not-a-uuid'])(
    'drops the non-UUID "%s" for both IDs (AC-7e)',
    (value) => {
      expect(contributionFiltersSchema.parse({ projectId: value, goalId: value })).toEqual({});
    },
  );

  it.each(['from', 'to', 'projectId', 'goalId'] as const)('drops a repeated %s (AC-7e)', (key) => {
    const value = key === 'from' || key === 'to' ? '2026-12-01' : ID;
    expect(contributionFiltersSchema.parse({ [key]: [value, value] })[key]).toBeUndefined();
  });

  it('still parses a reversed pair: the order is not a parse rule (AC-4)', () => {
    expect(contributionFiltersSchema.parse({ from: '2026-12-09', to: '2026-12-01' })).toEqual({
      from: '2026-12-09',
      to: '2026-12-01',
    });
  });

  it('ignores unknown keys such as cursor (AC-5)', () => {
    expect(contributionFiltersSchema.parse({ cursor: 'x', limit: '5', foo: 'bar' })).toEqual({});
  });

  it('never throws, whatever the input (AC-7e)', () => {
    expect(() =>
      contributionFiltersSchema.parse({ from: ['x'], to: 5, projectId: null, goalId: {} }),
    ).not.toThrow();
  });
});

describe('contributionTotalQuerySchema (US-04-18-web AC-6)', () => {
  it('keeps a UUID excludeId next to the four filters (AC-6)', () => {
    expect(
      contributionTotalQuerySchema.parse({
        from: '2026-12-01',
        to: '2026-12-09',
        projectId: ID,
        goalId: OTHER,
        excludeId: ID,
      }),
    ).toEqual({
      from: '2026-12-01',
      to: '2026-12-09',
      projectId: ID,
      goalId: OTHER,
      excludeId: ID,
    });
  });

  it('lower-cases an upper-case excludeId (AC-6, ADR-005)', () => {
    expect(contributionTotalQuerySchema.parse({ excludeId: ID.toUpperCase() }).excludeId).toBe(ID);
  });

  it.each(['', 'abc', '123', `${ID}x`, ID.slice(1), 'not-a-uuid', [ID, ID]])(
    'drops the malformed excludeId %j and keeps the other keys (AC-6)',
    (value) => {
      expect(contributionTotalQuerySchema.parse({ from: '2026-12-01', excludeId: value })).toEqual({
        from: '2026-12-01',
      });
    },
  );

  it('reads the four filters as contributionFiltersSchema does and ignores unknown keys (AC-6)', () => {
    const input = {
      from: '2026-02-30',
      to: '2026-12-09',
      projectId: 'abc',
      cursor: 'x',
      limit: '5',
    };
    expect(contributionTotalQuerySchema.parse(input)).toEqual(
      contributionFiltersSchema.parse(input),
    );
  });

  it('leaves contributionFiltersSchema at four keys: it strips excludeId (AC-6)', () => {
    expect(contributionFiltersSchema.parse({ goalId: OTHER, excludeId: ID })).toEqual({
      goalId: OTHER,
    });
  });
});
