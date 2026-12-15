import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../../common/api-error.js';
import {
  CurrentPrincipal,
  SessionGuard,
  type AuthenticatedPrincipal,
} from '../../identity/contracts/index.js';
import { WeekFinalizedError } from '../../weeks/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { CountGoalsByProject } from '../application/count-goals-by-project.js';
import { CreateGoal } from '../application/create-goal.js';
import { GetGoal } from '../application/get-goal.js';
import { parseGoalCursor } from '../application/goal-cursor.js';
import { ArchiveGoal } from '../application/archive-goal.js';
import { CompleteGoal } from '../application/complete-goal.js';
import { ReopenGoal } from '../application/reopen-goal.js';
import { RestoreGoal } from '../application/restore-goal.js';
import { UpdateGoal } from '../application/update-goal.js';
import { UpdateGoalProgress } from '../application/update-goal-progress.js';
import { ListGoals } from '../application/list-goals.js';
import { ListGoalProgressEvents } from '../application/list-goal-progress-events.js';
import { parseProgressEventCursor } from '../application/progress-event-cursor.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalDeadlineBeforeTodayError,
  GoalNameTakenError,
  GoalProgressBelowFullError,
  GoalProgressUnchangedError,
  GoalProjectArchivedError,
  GoalStaleWriteError,
} from '../domain/errors.js';
import { CreateGoalRequestDto } from './create-goal.request.dto.js';
import { GoalCountsResponseDto } from './goal-counts.response.dto.js';
import { GoalIdParamDto } from './goal-id.param.dto.js';
import { GoalPageResponseDto } from './goal-page.response.dto.js';
import { GoalProgressEventPageResponseDto } from './goal-progress-event.response.dto.js';
import {
  GoalDetailsResponseDto,
  GoalReadResponseDto,
  GoalResponseDto,
} from './goal.response.dto.js';
import { ListGoalProgressEventsQueryDto } from './list-goal-progress-events.query.dto.js';
import { ListGoalsQueryDto } from './list-goals.query.dto.js';
import { UpdateGoalProgressRequestDto } from './update-goal-progress.request.dto.js';
import { UpdateGoalRequestDto } from './update-goal.request.dto.js';

@ApiTags('goals')
@Controller('goals')
export class GoalsController {
  constructor(
    private readonly createGoalUseCase: CreateGoal,
    private readonly getGoalUseCase: GetGoal,
    private readonly listGoalsUseCase: ListGoals,
    private readonly updateGoalUseCase: UpdateGoal,
    private readonly archiveGoalUseCase: ArchiveGoal,
    private readonly restoreGoalUseCase: RestoreGoal,
    private readonly completeGoalUseCase: CompleteGoal,
    private readonly reopenGoalUseCase: ReopenGoal,
    private readonly countGoalsUseCase: CountGoalsByProject,
    private readonly updateGoalProgressUseCase: UpdateGoalProgress,
    private readonly listGoalProgressEventsUseCase: ListGoalProgressEvents,
  ) {}

  @Get()
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'listGoals' })
  @ApiOkResponse({ type: GoalPageResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  async list(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: ListGoalsQueryDto,
  ): Promise<GoalPageResponseDto> {
    const page = await this.listGoalsUseCase.execute({
      userId: principal.userId,
      view: query.view ?? 'active',
      status: query.status ?? null,
      projectId: query.projectId ?? null,
      priority: query.priority ?? null,
      limit: query.limit ?? 100,
      after: query.cursor ? parseGoalCursor(query.cursor) : null,
    });
    return GoalPageResponseDto.from(page);
  }

  /** Declared before `:id` so `counts` is not parsed as a Goal id. */
  @Get('counts')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'countGoals' })
  @ApiOkResponse({ type: GoalCountsResponseDto })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  async count(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ): Promise<GoalCountsResponseDto> {
    const counts = await this.countGoalsUseCase.execute({
      userId: principal.userId,
    });
    return GoalCountsResponseDto.from(counts);
  }

  @Get(':id')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getGoal' })
  @ApiOkResponse({ type: GoalReadResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  async get(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: GoalIdParamDto,
  ): Promise<GoalReadResponseDto> {
    try {
      const goal = await this.getGoalUseCase.execute({
        userId: principal.userId,
        goalId: params.id,
      });
      return GoalReadResponseDto.from(goal);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'goal_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      throw error;
    }
  }

  @Get(':id/progress-events')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'listGoalProgressEvents' })
  @ApiOkResponse({ type: GoalProgressEventPageResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  async listProgressEvents(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: GoalIdParamDto,
    @Query() query: ListGoalProgressEventsQueryDto,
  ): Promise<GoalProgressEventPageResponseDto> {
    try {
      const page = await this.listGoalProgressEventsUseCase.execute({
        userId: principal.userId,
        goalId: params.id,
        limit: query.limit ?? 10,
        after: query.cursor ? parseProgressEventCursor(query.cursor) : null,
      });
      return GoalProgressEventPageResponseDto.from(page);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'goal_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      throw error;
    }
  }

  @Post()
  @HttpCode(201)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'createGoal' })
  @ApiCreatedResponse({ type: GoalResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Project belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`project_not_found`.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`project_archived` (BR-009), or `goal_name_taken` (BR-008) with `fieldErrors.name`.',
  })
  @ApiUnprocessableEntityResponse({
    type: ApiErrorBody,
    description:
      '`goal_deadline_before_today` (BR-008) with `fieldErrors.deadline`: the Deadline is set or changed to a date before today of the Workspace.',
  })
  async create(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: CreateGoalRequestDto,
  ): Promise<GoalResponseDto> {
    try {
      const goal = await this.createGoalUseCase.execute({
        userId: principal.userId,
        projectId: body.projectId,
        name: body.name,
        description: body.description ?? null,
        priority: body.priority,
        deadline: body.deadline ?? null,
      });
      return GoalResponseDto.from(goal);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'project_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      if (error instanceof GoalProjectArchivedError) {
        throw new ApiErrorException(409, 'project_archived');
      }
      if (error instanceof GoalNameTakenError) {
        throw new ApiErrorException(409, 'goal_name_taken', {
          name: ['goal_name_taken'],
        });
      }
      if (error instanceof GoalDeadlineBeforeTodayError) {
        throw new ApiErrorException(422, 'goal_deadline_before_today', {
          deadline: ['goal_deadline_before_today'],
        });
      }
      throw error;
    }
  }

  @Patch(':id')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'updateGoal' })
  @ApiOkResponse({ type: GoalDetailsResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`project_archived` (BR-011), `goal_archived`, `stale_write` (ADR-012), or `goal_name_taken` (BR-008) with `fieldErrors.name`.',
  })
  @ApiUnprocessableEntityResponse({
    type: ApiErrorBody,
    description:
      '`goal_deadline_before_today` (BR-008) with `fieldErrors.deadline`: the Deadline is set or changed to a date before today of the Workspace.',
  })
  async update(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: GoalIdParamDto,
    @Body() body: UpdateGoalRequestDto,
  ): Promise<GoalDetailsResponseDto> {
    try {
      const goal = await this.updateGoalUseCase.execute({
        userId: principal.userId,
        goalId: params.id,
        name: body.name,
        description: body.description ?? null,
        priority: body.priority,
        deadline: body.deadline ?? null,
        version: body.version,
      });
      return GoalDetailsResponseDto.from(goal);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'goal_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      if (error instanceof GoalProjectArchivedError) {
        throw new ApiErrorException(409, 'project_archived');
      }
      if (error instanceof GoalArchivedError) {
        throw new ApiErrorException(409, 'goal_archived');
      }
      if (error instanceof GoalStaleWriteError) {
        throw new ApiErrorException(409, 'stale_write');
      }
      if (error instanceof GoalNameTakenError) {
        throw new ApiErrorException(409, 'goal_name_taken', {
          name: ['goal_name_taken'],
        });
      }
      if (error instanceof GoalDeadlineBeforeTodayError) {
        throw new ApiErrorException(422, 'goal_deadline_before_today', {
          deadline: ['goal_deadline_before_today'],
        });
      }
      throw error;
    }
  }

  @Patch(':id/progress')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'updateGoalProgress' })
  @ApiOkResponse({ type: GoalDetailsResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`week_finalized`, `project_archived`, `goal_archived`, `goal_completed` (checked in this order), then `stale_write` (ADR-012).',
  })
  @ApiUnprocessableEntityResponse({
    type: ApiErrorBody,
    description:
      '`goal_progress_unchanged` (BR-016) with `fieldErrors.progress`: the value equals the current progress.',
  })
  async updateProgress(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: GoalIdParamDto,
    @Body() body: UpdateGoalProgressRequestDto,
  ): Promise<GoalDetailsResponseDto> {
    try {
      const goal = await this.updateGoalProgressUseCase.execute({
        userId: principal.userId,
        goalId: params.id,
        progress: body.progress,
        note: body.note ?? null,
        version: body.version,
      });
      return GoalDetailsResponseDto.from(goal);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'goal_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      if (error instanceof WeekFinalizedError) {
        throw new ApiErrorException(409, 'week_finalized');
      }
      if (error instanceof GoalProjectArchivedError) {
        throw new ApiErrorException(409, 'project_archived');
      }
      if (error instanceof GoalArchivedError) {
        throw new ApiErrorException(409, 'goal_archived');
      }
      if (error instanceof GoalCompletedError) {
        throw new ApiErrorException(409, 'goal_completed');
      }
      if (error instanceof GoalStaleWriteError) {
        throw new ApiErrorException(409, 'stale_write');
      }
      if (error instanceof GoalProgressUnchangedError) {
        throw new ApiErrorException(422, 'goal_progress_unchanged', {
          progress: ['goal_progress_unchanged'],
        });
      }
      throw error;
    }
  }

  @Post(':id/archive')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'archiveGoal' })
  @ApiOkResponse({ type: GoalDetailsResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`project_archived` (BR-011): archiving a Goal under an archived Project.',
  })
  async archive(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: GoalIdParamDto,
  ): Promise<GoalDetailsResponseDto> {
    try {
      const goal = await this.archiveGoalUseCase.execute({
        userId: principal.userId,
        goalId: params.id,
      });
      return GoalDetailsResponseDto.from(goal);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'goal_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      if (error instanceof GoalProjectArchivedError) {
        throw new ApiErrorException(409, 'project_archived');
      }
      throw error;
    }
  }

  @Post(':id/restore')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'restoreGoal' })
  @ApiOkResponse({ type: GoalDetailsResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`project_archived` (BR-011): restoring a Goal under an archived Project.',
  })
  async restore(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: GoalIdParamDto,
  ): Promise<GoalDetailsResponseDto> {
    try {
      const goal = await this.restoreGoalUseCase.execute({
        userId: principal.userId,
        goalId: params.id,
      });
      return GoalDetailsResponseDto.from(goal);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'goal_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      if (error instanceof GoalProjectArchivedError) {
        throw new ApiErrorException(409, 'project_archived');
      }
      throw error;
    }
  }

  @Post(':id/complete')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'completeGoal' })
  @ApiOkResponse({ type: GoalDetailsResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`project_archived` (BR-011), `goal_archived`, `goal_progress_below_100` (BR-010): the Goal cannot be completed, checked in this order.',
  })
  async complete(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: GoalIdParamDto,
  ): Promise<GoalDetailsResponseDto> {
    try {
      const goal = await this.completeGoalUseCase.execute({
        userId: principal.userId,
        goalId: params.id,
      });
      return GoalDetailsResponseDto.from(goal);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'goal_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      if (error instanceof GoalProjectArchivedError) {
        throw new ApiErrorException(409, 'project_archived');
      }
      if (error instanceof GoalArchivedError) {
        throw new ApiErrorException(409, 'goal_archived');
      }
      if (error instanceof GoalProgressBelowFullError) {
        throw new ApiErrorException(409, 'goal_progress_below_100');
      }
      throw error;
    }
  }

  @Post(':id/reopen')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'reopenGoal' })
  @ApiOkResponse({ type: GoalDetailsResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`project_archived` (BR-011), `goal_archived`: the Goal cannot be reopened, checked in this order.',
  })
  async reopen(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: GoalIdParamDto,
  ): Promise<GoalDetailsResponseDto> {
    try {
      const goal = await this.reopenGoalUseCase.execute({
        userId: principal.userId,
        goalId: params.id,
      });
      return GoalDetailsResponseDto.from(goal);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'goal_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      if (error instanceof GoalProjectArchivedError) {
        throw new ApiErrorException(409, 'project_archived');
      }
      if (error instanceof GoalArchivedError) {
        throw new ApiErrorException(409, 'goal_archived');
      }
      throw error;
    }
  }
}
