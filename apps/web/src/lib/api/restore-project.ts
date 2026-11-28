import 'server-only';
import type { RestoreProjectData } from '@archipelago/api-client';
import { callProjectTransition } from './call-project-transition';
import type { Result } from './types';

const PATH = '/api/v1/projects/{id}/restore' satisfies RestoreProjectData['url'];

export function restoreProject(id: string): Promise<Result<{ id: string }>> {
  return callProjectTransition(id, PATH);
}
