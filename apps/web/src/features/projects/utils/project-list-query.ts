import { infiniteQueryOptions } from '@tanstack/react-query';
import { PROJECTS_LIST_QUERY_KEY } from '@/lib/utils/projects-query-key';
import { getProjectListPage } from '../requests/get-project-list-page';
import type { ProjectListPage, ProjectStatusFilter } from '../types';

/** What a failed read of a Projects List page carries to the hook: the session ended, or anything else. */
export class ProjectListReadError extends Error {
  constructor(readonly kind: 'session_ended' | 'failed') {
    super(kind);
  }
}

/** The list prefix and the schema-parsed URL `status`: a cursor is never part of the key. */
export function projectListQueryKey(status: ProjectStatusFilter) {
  return [...PROJECTS_LIST_QUERY_KEY, { status }] as const;
}

export function projectListQueryOptions(
  status: ProjectStatusFilter,
  redirectIfEnded: (body: unknown) => boolean,
) {
  return infiniteQueryOptions({
    queryKey: projectListQueryKey(status),
    initialPageParam: null as string | null,
    getNextPageParam: ({ nextCursor }: ProjectListPage) => nextCursor,
    queryFn: async ({ pageParam }): Promise<ProjectListPage> => {
      const outcome = await getProjectListPage(status, pageParam, redirectIfEnded);
      if (outcome.kind !== 'page') throw new ProjectListReadError(outcome.kind);
      return outcome.page;
    },
  });
}
