import { Logger } from '@nestjs/common';
import {
  assertWorkspaceResource,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from './workspace-resource-access.js';

const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const caller = { userId: 'user-1', workspaceId: 'ws-caller' };

function check(ownerWorkspaceId: string | null) {
  return () =>
    assertWorkspaceResource({
      resourceType: 'project',
      resource: ownerWorkspaceId ? { id: PROJECT_ID, ownerWorkspaceId } : null,
      caller,
    });
}

describe('assertWorkspaceResource (ADR-011)', () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
  });

  it('throws WorkspaceResourceNotFoundError with the resource type when no row exists, and logs nothing (AC-2)', () => {
    let error: unknown;
    try {
      check(null)();
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe(
      'project',
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('throws WorkspaceAccessDeniedError for another Workspace and warns once with userId, resourceType and resourceId only (AC-3)', () => {
    expect(check('ws-other')).toThrow(WorkspaceAccessDeniedError);

    expect(warn).toHaveBeenCalledTimes(1);
    const args = warn.mock.calls[0]!;
    expect(args[0]).toBe('workspace resource access refused');
    expect(args[1]).toEqual({
      userId: 'user-1',
      resourceType: 'project',
      resourceId: PROJECT_ID,
    });
    expect(JSON.stringify(args)).not.toContain('ws-other');
    expect(JSON.stringify(args)).not.toContain('ws-caller');
  });

  it('returns without a log line when the Workspace is the caller own (AC-3)', () => {
    expect(check('ws-caller')).not.toThrow();
    expect(warn).not.toHaveBeenCalled();
  });
});
