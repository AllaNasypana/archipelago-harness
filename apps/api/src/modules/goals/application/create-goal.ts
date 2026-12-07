import { nameKey } from '../../../common/name.js';
import type { Priority } from '../../../common/priority.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { GoalProjectArchivedError } from '../domain/errors.js';
import type { GoalRepository, GoalView } from './goal-repository.js';

/** Creates an Active Goal under an Active Project of the caller's Workspace (BR-008, BR-009, D-03-14). */
export class CreateGoal {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly projectReferences: ProjectReferences,
    private readonly goals: GoalRepository,
  ) {}

  execute(command: {
    userId: string;
    projectId: string;
    name: string;
    description: string | null;
    priority: Priority;
    deadline: string | null;
  }): Promise<GoalView> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const project = await this.projectReferences.lockForNewChild(
        {
          projectId: command.projectId,
          caller: { userId: command.userId, workspaceId },
        },
        tx,
      );
      if (project.archived) throw new GoalProjectArchivedError();
      return this.goals.create(
        {
          workspaceId,
          projectId: command.projectId,
          name: command.name,
          nameKey: nameKey(command.name),
          description: command.description,
          priority: command.priority,
          deadline: command.deadline,
        },
        tx,
      );
    });
  }
}
