import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { PersonalWorkspaces } from './application/personal-workspaces.js';
import { WorkspaceRepository } from './application/workspace-repository.js';
import { PrismaWorkspaceRepository } from './infrastructure/prisma-workspace-repository.js';

@Module({
  imports: [DatabaseModule],
  providers: [
    { provide: WorkspaceRepository, useClass: PrismaWorkspaceRepository },
    {
      provide: PersonalWorkspaces,
      inject: [WorkspaceRepository],
      useFactory: (workspaces: WorkspaceRepository) =>
        new PersonalWorkspaces(workspaces),
    },
  ],
  exports: [PersonalWorkspaces],
})
export class WorkspacesModule {}
