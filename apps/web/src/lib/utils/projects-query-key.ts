/** The prefix of every Projects query key; a Project or Goal mutation invalidates by it (D-02-13). */
export const PROJECTS_QUERY_KEY = ['projects'] as const;
/** The prefix of every Projects List query key, under `PROJECTS_QUERY_KEY` (US-03-17-web). */
export const PROJECTS_LIST_QUERY_KEY = ['projects', 'list'] as const;
