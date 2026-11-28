export const PROJECT_STATUS_FILTERS = ['active', 'archived', 'all'] as const;
export type ProjectStatusFilter = (typeof PROJECT_STATUS_FILTERS)[number];
