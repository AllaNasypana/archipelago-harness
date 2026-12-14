import { Module } from '@nestjs/common';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { CallerWorkspace } from './application/caller-workspace.js';
import { GetWorkspaceRevision } from './application/get-workspace-revision.js';
import { PersonalWorkspaces } from './application/personal-workspaces.js';
import { WorkspaceRepository } from './application/workspace-repository.js';
import { PrismaWorkspaceRepository } from './infrastructure/prisma-workspace-repository.js';
import { WorkspaceController } from './presentation/workspace.controller.js';

@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [WorkspaceController],
  providers: [
    { provide: WorkspaceRepository, useClass: PrismaWorkspaceRepository },
    provide(PersonalWorkspaces, [WorkspaceRepository]),
    provide(CallerWorkspace, [WorkspaceRepository]),
    provide(GetWorkspaceRevision, [
      UnitOfWork,
      CallerWorkspace,
      WorkspaceRepository,
    ]),
  ],
  exports: [PersonalWorkspaces, CallerWorkspace, GetWorkspaceRevision],
})
export class WorkspacesModule {}
