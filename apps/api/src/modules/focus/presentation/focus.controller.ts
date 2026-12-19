import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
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
import { ConfirmFirstPlan } from '../application/confirm-first-plan.js';
import { GetGoalArchiveImpact } from '../application/get-goal-archive-impact.js';
import { GetGoalCompletionImpact } from '../application/get-goal-completion-impact.js';
import { GetProjectArchiveImpact } from '../application/get-project-archive-impact.js';
import { GetCarryForward } from '../application/get-carry-forward.js';
import { GetExpectedAttention } from '../application/get-expected-attention.js';
import { GetWeekPlanningState } from '../application/get-week-planning-state.js';
import { GetWeeklyPlan } from '../application/get-weekly-plan.js';
import { ListWeeklyPlanVersions } from '../application/list-weekly-plan-versions.js';
import { SavePlanChanges } from '../application/save-plan-changes.js';
import { ListEligibleGoals } from '../application/list-eligible-goals.js';
import { parseEligibleGoalCursor } from '../application/eligible-goal-cursor.js';
import {
  PlanGoalsNotEligibleError,
  StalePlanWriteError,
  WeekBeyondPlanningRangeError,
  WeekInPastError,
} from '../domain/errors.js';
import { ConfirmWeeklyPlanRequestDto } from './confirm-weekly-plan.request.dto.js';
import {
  GoalArchiveImpactResponseDto,
  GoalCompletionImpactResponseDto,
  ProjectArchiveImpactResponseDto,
} from './impact.response.dto.js';
import {
  ImpactGoalParamsDto,
  ImpactProjectParamsDto,
} from './impact-params.dto.js';
import { ExpectedAttentionQueryDto } from './expected-attention.query.dto.js';
import { ExpectedAttentionResponseDto } from './expected-attention.response.dto.js';
import { EligibleGoalPageResponseDto } from './eligible-goal.response.dto.js';
import { EligibleGoalsQueryDto } from './eligible-goals.query.dto.js';
import { SaveWeeklyPlanRequestDto } from './save-weekly-plan.request.dto.js';
import { WeekPlanningStateQueryDto } from './week-planning-state.query.dto.js';
import { WeekPlanningStateResponseDto } from './week-planning-state.response.dto.js';
import { WeeklyPlanParamsDto } from './weekly-plan.params.dto.js';
import { WeeklyPlanResponseDto } from './weekly-plan.response.dto.js';
import { WeeklyPlanVersionsResponseDto } from './weekly-plan-versions.response.dto.js';

const NO_STORE = {
  'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
};
const SESSION_CODES =
  '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.';

@ApiTags('focus')
@Controller('focus')
export class FocusController {
  constructor(
    private readonly getWeekPlanningStateUseCase: GetWeekPlanningState,
    private readonly confirmFirstPlanUseCase: ConfirmFirstPlan,
    private readonly getWeeklyPlanUseCase: GetWeeklyPlan,
    private readonly listEligibleGoalsUseCase: ListEligibleGoals,
    private readonly getExpectedAttentionUseCase: GetExpectedAttention,
    private readonly savePlanChangesUseCase: SavePlanChanges,
    private readonly getCarryForwardUseCase: GetCarryForward,
    private readonly listWeeklyPlanVersionsUseCase: ListWeeklyPlanVersions,
    private readonly getProjectArchiveImpactUseCase: GetProjectArchiveImpact,
    private readonly getGoalArchiveImpactUseCase: GetGoalArchiveImpact,
    private readonly getGoalCompletionImpactUseCase: GetGoalCompletionImpact,
  ) {}

  @Get('impact/project-archive/:projectId')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getProjectArchiveImpact',
    description:
      'The Goals archiving a Project takes with it and the current or future weeks whose plan would need a review (BR-009 D43, D45, BR-019 D44). Information only.',
  })
  @ApiOkResponse({ type: ProjectArchiveImpactResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Project belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`project_not_found`.',
  })
  async getProjectArchiveImpact(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: ImpactProjectParamsDto,
  ): Promise<ProjectArchiveImpactResponseDto> {
    try {
      return ProjectArchiveImpactResponseDto.from(
        await this.getProjectArchiveImpactUseCase.execute({
          userId: principal.userId,
          projectId: params.projectId,
        }),
      );
    } catch (error) {
      throw toApiError(error, 'project_not_found');
    }
  }

  @Get('impact/goal-archive/:goalId')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getGoalArchiveImpact',
    description:
      'The current or future weeks whose plan would need a review once the Goal is archived (BR-010 D45, D-06-31). Information only.',
  })
  @ApiOkResponse({ type: GoalArchiveImpactResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  async getGoalArchiveImpact(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: ImpactGoalParamsDto,
  ): Promise<GoalArchiveImpactResponseDto> {
    try {
      return GoalArchiveImpactResponseDto.from(
        await this.getGoalArchiveImpactUseCase.execute({
          userId: principal.userId,
          goalId: params.goalId,
        }),
      );
    } catch (error) {
      throw toApiError(error);
    }
  }

  @Get('impact/goal-completion/:goalId')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getGoalCompletionImpact',
    description:
      'The future weeks whose plan would need a review once the Goal is completed, and whether the current week plan holds it (BR-010 D45, WF-AC-42). Information only.',
  })
  @ApiOkResponse({ type: GoalCompletionImpactResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  async getGoalCompletionImpact(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: ImpactGoalParamsDto,
  ): Promise<GoalCompletionImpactResponseDto> {
    try {
      return GoalCompletionImpactResponseDto.from(
        await this.getGoalCompletionImpactUseCase.execute({
          userId: principal.userId,
          goalId: params.goalId,
        }),
      );
    } catch (error) {
      throw toApiError(error);
    }
  }

  @Get('planning-state')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getWeekPlanningState' })
  @ApiOkResponse({ type: WeekPlanningStateResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getWeekPlanningState(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: WeekPlanningStateQueryDto,
  ): Promise<WeekPlanningStateResponseDto> {
    return WeekPlanningStateResponseDto.from(
      await this.getWeekPlanningStateUseCase.execute({
        userId: principal.userId,
        week: query.week,
      }),
    );
  }

  @Get('plans/:week')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getWeeklyPlan',
    description:
      'The Current version of the plan of a week; `plan` is null for No Confirmed Plan (BR-020, D-06-13).',
  })
  @ApiOkResponse({ type: WeeklyPlanResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getWeeklyPlan(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeeklyPlanParamsDto,
  ): Promise<WeeklyPlanResponseDto> {
    return WeeklyPlanResponseDto.from(
      await this.getWeeklyPlanUseCase.execute({
        userId: principal.userId,
        week: params.week,
      }),
    );
  }

  @Get('plans/:week/versions')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'listWeeklyPlanVersions',
    description:
      'Every confirmed version of the plan of a week, newest first, each a whole snapshot with its Goals in the current plan order (BR-020, D41, D-06-20); `version` is 0 and `items` empty for No Confirmed Plan.',
  })
  @ApiOkResponse({ type: WeeklyPlanVersionsResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async listWeeklyPlanVersions(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeeklyPlanParamsDto,
  ): Promise<WeeklyPlanVersionsResponseDto> {
    return WeeklyPlanVersionsResponseDto.from(
      await this.listWeeklyPlanVersionsUseCase.execute({
        userId: principal.userId,
        week: params.week,
      }),
    );
  }

  @Get('plans/:week/carry-forward')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getCarryForward',
    description:
      "The Current plan of the week before `week` to carry forward; `plan` is the preceding week's and null when nothing is carried (BR-021, D-06-19).",
  })
  @ApiOkResponse({ type: WeeklyPlanResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getCarryForward(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeeklyPlanParamsDto,
  ): Promise<WeeklyPlanResponseDto> {
    return WeeklyPlanResponseDto.from(
      await this.getCarryForwardUseCase.execute({
        userId: principal.userId,
        week: params.week,
      }),
    );
  }

  @Get('eligible-goals')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'listEligibleGoals',
    description:
      'Active, non-archived Goals of Active Projects that can newly join a plan (BR-022).',
  })
  @ApiOkResponse({ type: EligibleGoalPageResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async listEligibleGoals(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: EligibleGoalsQueryDto,
  ): Promise<EligibleGoalPageResponseDto> {
    return EligibleGoalPageResponseDto.from(
      await this.listEligibleGoalsUseCase.execute({
        userId: principal.userId,
        limit: query.limit ?? 100,
        after: query.cursor ? parseEligibleGoalCursor(query.cursor) : null,
      }),
    );
  }

  @Get('expected-attention')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getExpectedAttention',
    description:
      'The recommended Expected Attention of the chosen Goals, in request order, from their current priorities (BR-023, D-06-15).',
  })
  @ApiOkResponse({ type: ExpectedAttentionResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description: '`forbidden`: a Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  async getExpectedAttention(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: ExpectedAttentionQueryDto,
  ): Promise<ExpectedAttentionResponseDto> {
    try {
      return ExpectedAttentionResponseDto.from(
        await this.getExpectedAttentionUseCase.execute({
          userId: principal.userId,
          goalIds: query.goalId,
        }),
      );
    } catch (error) {
      throw toApiError(error);
    }
  }

  @Post('plans/:week')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'confirmWeeklyPlan',
    description:
      'Confirms the first plan of a week: version 1, Original and Current Plan (BR-019, BR-020, D41). The week lies from the current week to 4 weeks after it (D40).',
  })
  @ApiCreatedResponse({ type: WeeklyPlanResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description: '`forbidden`: a Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  @ApiUnprocessableEntityResponse({
    type: ApiErrorBody,
    description:
      '`week_in_past`: the week is before the current one; `week_beyond_planning_range`: more than 4 weeks after it (D-06-14).',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`week_finalized`; `project_archived`, `goal_archived` or `goal_completed` with `fieldErrors` `goals.<i>.goalId` (BR-022); `stale_write`: the week already has a plan (ADR-012, D-06-09).',
  })
  async confirmWeeklyPlan(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeeklyPlanParamsDto,
    @Body() body: ConfirmWeeklyPlanRequestDto,
  ): Promise<WeeklyPlanResponseDto> {
    try {
      return WeeklyPlanResponseDto.from(
        await this.confirmFirstPlanUseCase.execute({
          userId: principal.userId,
          week: params.week,
          goals: body.goals.map(({ goalId, plannedAttention }) => ({
            goalId,
            plannedAttention,
          })),
        }),
      );
    } catch (error) {
      throw toApiError(error);
    }
  }

  @Put('plans/:week')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'saveWeeklyPlan',
    description:
      'Saves a confirmed plan of a current or future week. A change of Goals or Planned Attention stores version N + 1; a new order alone rewrites the order with no version; an unchanged save writes nothing (BR-020 D41, D-06-16).',
  })
  @ApiOkResponse({ type: WeeklyPlanResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description: '`forbidden`: a Goal belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`goal_not_found`.',
  })
  @ApiUnprocessableEntityResponse({
    type: ApiErrorBody,
    description:
      '`week_in_past`: the week is before the current one; `week_beyond_planning_range`: more than 4 weeks after it (D-06-14).',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`week_finalized`; `stale_write`: a `version` other than the Current one, or no plan (ADR-012, D-06-17); then `project_archived`, `goal_archived` or `goal_completed` with `fieldErrors` `goals.<i>.goalId` for newly added Goals (BR-022).',
  })
  async saveWeeklyPlan(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeeklyPlanParamsDto,
    @Body() body: SaveWeeklyPlanRequestDto,
  ): Promise<WeeklyPlanResponseDto> {
    try {
      return WeeklyPlanResponseDto.from(
        await this.savePlanChangesUseCase.execute({
          userId: principal.userId,
          week: params.week,
          version: body.version,
          goals: body.goals.map(({ goalId, plannedAttention }) => ({
            goalId,
            plannedAttention,
          })),
        }),
      );
    } catch (error) {
      throw toApiError(error);
    }
  }
}

function toApiError(
  error: unknown,
  notFoundCode: 'goal_not_found' | 'project_not_found' = 'goal_not_found',
): unknown {
  if (error instanceof WorkspaceResourceNotFoundError) {
    return new ApiErrorException(404, notFoundCode);
  }
  if (error instanceof WorkspaceAccessDeniedError) {
    return new ApiErrorException(403, 'forbidden');
  }
  if (error instanceof WeekInPastError) {
    return new ApiErrorException(422, 'week_in_past');
  }
  if (error instanceof WeekBeyondPlanningRangeError) {
    return new ApiErrorException(422, 'week_beyond_planning_range');
  }
  if (error instanceof WeekFinalizedError) {
    return new ApiErrorException(409, 'week_finalized');
  }
  if (error instanceof PlanGoalsNotEligibleError) {
    return new ApiErrorException(
      409,
      error.goals[0]!.reason,
      Object.fromEntries(
        error.goals.map(({ index, reason }) => [
          `goals.${index}.goalId`,
          [reason],
        ]),
      ),
    );
  }
  if (error instanceof StalePlanWriteError) {
    return new ApiErrorException(409, 'stale_write');
  }
  return error;
}
