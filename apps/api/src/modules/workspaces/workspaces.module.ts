import { Module } from '@nestjs/common';
import { provide } from '../../common/provide.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { CallerWorkspace } from './application/caller-workspace.js';
import { PersonalWorkspaces } from './application/personal-workspaces.js';
import { WorkspaceRepository } from './application/workspace-repository.js';
import { PrismaWorkspaceRepository } from './infrastructure/prisma-workspace-repository.js';

@Module({
  imports: [DatabaseModule],
  providers: [
    { provide: WorkspaceRepository, useClass: PrismaWorkspaceRepository },
    provide(PersonalWorkspaces, [WorkspaceRepository]),
    provide(CallerWorkspace, [WorkspaceRepository]),
  ],
  exports: [PersonalWorkspaces, CallerWorkspace],
})
export class WorkspacesModule {}
