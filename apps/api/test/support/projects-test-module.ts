import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { FakeClock } from './fake-clock.js';
import type { Clock } from '../../src/common/clock.js';
import { UnitOfWork } from '../../src/common/unit-of-work.js';
import { DatabaseModule } from '../../src/infrastructure/database/database.module.js';
import { ArchiveProject } from '../../src/modules/projects/application/archive-project.js';
import { RestoreProject } from '../../src/modules/projects/application/restore-project.js';
import { CreateProject } from '../../src/modules/projects/application/create-project.js';
import { GetProject } from '../../src/modules/projects/application/get-project.js';
import { UpdateProject } from '../../src/modules/projects/application/update-project.js';
import { ListProjects } from '../../src/modules/projects/application/list-projects.js';
import { PrismaProjectRepository } from '../../src/modules/projects/infrastructure/prisma-project-repository.js';
import { CallerWorkspace } from '../../src/modules/workspaces/application/caller-workspace.js';
import { PrismaWorkspaceRepository } from '../../src/modules/workspaces/infrastructure/prisma-workspace-repository.js';

export interface ProjectsTestApp {
  moduleRef: TestingModule;
  unitOfWork: UnitOfWork;
  workspaces: PrismaWorkspaceRepository;
  projects: PrismaProjectRepository;
  createProject: CreateProject;
  listProjects: ListProjects;
  getProject: GetProject;
  updateProject: UpdateProject;
  archiveProject: ArchiveProject;
  restoreProject: RestoreProject;
}

/** The real Prisma adapters and Unit of Work, wired by hand: no HTTP, no identity module. */
export async function compileProjectsTestModule(
  options: { clock?: Clock } = {},
): Promise<ProjectsTestApp> {
  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule.forRoot(), DatabaseModule],
  }).compile();
  await moduleRef.init();
  const unitOfWork = moduleRef.get(UnitOfWork, { strict: false });
  const workspaces = new PrismaWorkspaceRepository();
  const projects = new PrismaProjectRepository();
  return {
    moduleRef,
    unitOfWork,
    workspaces,
    projects,
    createProject: new CreateProject(
      unitOfWork,
      new CallerWorkspace(workspaces),
      projects,
    ),
    listProjects: new ListProjects(
      unitOfWork,
      new CallerWorkspace(workspaces),
      projects,
    ),
    getProject: new GetProject(
      unitOfWork,
      new CallerWorkspace(workspaces),
      projects,
    ),
    updateProject: new UpdateProject(
      unitOfWork,
      new CallerWorkspace(workspaces),
      projects,
    ),
    archiveProject: new ArchiveProject(
      unitOfWork,
      new CallerWorkspace(workspaces),
      projects,
      options.clock ?? new FakeClock(),
    ),
    restoreProject: new RestoreProject(
      unitOfWork,
      new CallerWorkspace(workspaces),
      projects,
    ),
  };
}
