export const PRIORITIES = ['P1', 'P2', 'P3'] as const;
/** The `status` values of the Projects list; the first is the default (D-02-15). */
export const PROJECT_STATUS_FILTERS = ['active', 'archived', 'all'] as const;
/** The query key of every Projects list; a create invalidates it (D-02-13). */
export const PROJECTS_QUERY_KEY = ['projects'] as const;
export const DESCRIPTION_MAX = 1000;
/** The form fields in tab order; the BFF and the form report errors for these only. */
export const CREATE_PROJECT_FIELDS = ['name', 'priority', 'description'] as const;
/** The largest `version` the api accepts (a PostgreSQL integer). */
export const PROJECT_VERSION_MAX = 2147483647;
/** The `id` of the Project page title; focus moves to it after an archive or restore. */
export const PROJECT_TITLE_ID = 'project-title';
