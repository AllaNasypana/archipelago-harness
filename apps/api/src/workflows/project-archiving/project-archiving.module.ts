import { Module } from '@nestjs/common';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { GoalArchiving } from '../../modules/goals/contracts/index.js';
import { GoalsModule } from '../../modules/goals/goals.module.js';
import { IdentityModule } from '../../modules/identity/identity.module.js';
import { ProjectLifecycle } from '../../modules/projects/contracts/index.js';
import { ProjectsModule } from '../../modules/projects/projects.module.js';
import { CallerWorkspace } from '../../modules/workspaces/contracts/index.js';
import { WorkspacesModule } from '../../modules/workspaces/workspaces.module.js';
import { ArchiveProject } from './archive-project.js';
import { ProjectArchivingController } from './project-archiving.controller.js';
import { RestoreProject } from './restore-project.js';

/**
 * Owns `POST /projects/:id/archive` and `/restore`: the Project and its Goals change in one Unit
 * of Work, and the workflow reaches modules only through their `contracts/`.
 */
@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    WorkspacesModule,
    ProjectsModule,
    GoalsModule,
  ],
  controllers: [ProjectArchivingController],
  providers: [
    provide(ArchiveProject, [
      UnitOfWork,
      CallerWorkspace,
      ProjectLifecycle,
      GoalArchiving,
    ]),
    provide(RestoreProject, [
      UnitOfWork,
      CallerWorkspace,
      ProjectLifecycle,
      GoalArchiving,
    ]),
  ],
})
export class ProjectArchivingModule {}
