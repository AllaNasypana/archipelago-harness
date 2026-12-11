import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { contributionFiltersSchema } from '../schemas/contribution-filters-schema';
import { contributionListHref } from './contribution-filters';
import { goalContributionsHref } from './goal-contributions-href';

const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
const TODAY = '2026-11-28';

describe('goalContributionsHref (US-04-25-web AC-1, AC-5, D-04-04, D-04-42)', () => {
  it.each(['en', 'uk'] as const)(
    'opens the list of the Goal and its Project up to today under the %s prefix (AC-1)',
    (locale) => {
      expect(goalContributionsHref(locale, GOAL, PROJECT, TODAY)).toBe(
        `/${locale}/contributions?to=${TODAY}&projectId=${PROJECT}&goalId=${GOAL}`,
      );
    },
  );

  it('carries to, projectId and goalId in that order, never from (AC-1)', () => {
    const url = new URL(goalContributionsHref('en', GOAL, PROJECT, TODAY), 'http://x');

    expect(url.pathname).toBe('/en/contributions');
    expect([...url.searchParams.keys()]).toEqual(['to', 'projectId', 'goalId']);
    expect(url.searchParams.has('from')).toBe(false);
  });

  it('round-trips through the list filter parse and the list href builder (AC-1)', () => {
    const href = goalContributionsHref('en', GOAL, PROJECT, TODAY);
    const query = new URL(href, 'http://x').searchParams;

    const filters = contributionFiltersSchema.parse(searchParamsRecord(query));

    expect(filters).toEqual({ to: TODAY, projectId: PROJECT, goalId: GOAL });
    expect(contributionListHref('en', filters)).toBe(href);
  });

  it('drops projectId and keeps to first when the Project is unknown (AC-5, C1)', () => {
    expect(goalContributionsHref('en', GOAL, null, TODAY)).toBe(
      `/en/contributions?to=${TODAY}&goalId=${GOAL}`,
    );
  });
});
