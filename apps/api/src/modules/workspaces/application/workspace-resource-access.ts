import { Logger } from '@nestjs/common';

export type WorkspaceResourceType = 'project' | 'goal' | 'contribution';

export class WorkspaceResourceNotFoundError extends Error {
  constructor(readonly resourceType: WorkspaceResourceType) {
    super('workspace resource not found');
  }
}

export class WorkspaceAccessDeniedError extends Error {
  constructor() {
    super('workspace access denied');
  }
}

const logger = new Logger('WorkspaceResourceAccess');

/** ADR-011 load-then-check: no row is not found; another Workspace's row is refused with one warn (D-02-16). */
export function assertWorkspaceResource(check: {
  resourceType: WorkspaceResourceType;
  resource: { id: string; ownerWorkspaceId: string } | null;
  caller: { userId: string; workspaceId: string };
}): void {
  const { resourceType, resource, caller } = check;
  if (resource === null) throw new WorkspaceResourceNotFoundError(resourceType);
  if (resource.ownerWorkspaceId === caller.workspaceId) return;
  logger.warn('workspace resource access refused', {
    userId: caller.userId,
    resourceType,
    resourceId: resource.id,
  });
  throw new WorkspaceAccessDeniedError();
}
