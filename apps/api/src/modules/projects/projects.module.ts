import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../../common/clock.js';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { CallerWorkspace } from '../workspaces/contracts/index.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { CreateProject } from './application/create-project.js';
import { GetProject } from './application/get-project.js';
import { ListProjects } from './application/list-projects.js';
import { UpdateProject } from './application/update-project.js';
import { ProjectLifecycle } from './application/project-lifecycle.js';
import { ProjectReferences } from './application/project-references.js';
import { ProjectRepository } from './application/project-repository.js';
import { PrismaProjectRepository } from './infrastructure/prisma-project-repository.js';
import { ProjectsController } from './presentation/projects.controller.js';

@Module({
  imports: [DatabaseModule, IdentityModule, WorkspacesModule],
  controllers: [ProjectsController],
  providers: [
    { provide: ProjectRepository, useClass: PrismaProjectRepository },
    provide(CreateProject, [UnitOfWork, CallerWorkspace, ProjectRepository]),
    provide(ListProjects, [UnitOfWork, CallerWorkspace, ProjectRepository]),
    provide(GetProject, [UnitOfWork, CallerWorkspace, ProjectRepository]),
    provide(UpdateProject, [UnitOfWork, CallerWorkspace, ProjectRepository]),
    { provide: Clock, useClass: SystemClock },
    provide(ProjectLifecycle, [ProjectRepository, Clock]),
    provide(ProjectReferences, [ProjectRepository]),
  ],
  exports: [ProjectReferences, ProjectLifecycle],
})
export class ProjectsModule {}
