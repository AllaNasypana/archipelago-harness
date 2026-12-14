import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../../common/api-error.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalNotActiveOnDateError,
  GoalProjectArchivedError,
} from '../../goals/contracts/index.js';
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
import { parseContributionCursor } from '../application/contribution-cursor.js';
import { CreateContribution } from '../application/create-contribution.js';
import { DeleteContribution } from '../application/delete-contribution.js';
import { GetContributionTotal } from '../application/get-contribution-total.js';
import { ListContributions } from '../application/list-contributions.js';
import { UpdateContribution } from '../application/update-contribution.js';
import {
  ContributionDateInFutureError,
  StaleContributionWriteError,
} from '../domain/errors.js';
import { ContributionIdParamDto } from './contribution-id.param.dto.js';
import { ContributionPageResponseDto } from './contribution-page.response.dto.js';
import { ContributionTotalResponseDto } from './contribution-total.response.dto.js';
import { ContributionResponseDto } from './contribution.response.dto.js';
import { CreateContributionRequestDto } from './create-contribution.request.dto.js';
import { GetContributionTotalQueryDto } from './get-contribution-total.query.dto.js';
import { ListContributionsQueryDto } from './list-contributions.query.dto.js';
import { UpdateContributionRequestDto } from './update-contribution.request.dto.js';

@ApiTags('contributions')
@Controller('contributions')
export class ContributionsController {
  constructor(
    private readonly createContributionUseCase: CreateContribution,
    private readonly listContributionsUseCase: ListContributions,
    private readonly getContributionTotalUseCase: GetContributionTotal,
    private readonly updateContributionUseCase: UpdateContribution,
    private readonly deleteContributionUseCase: DeleteContribution,
  ) {}

  @Get()
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'listContributions' })
  @ApiOkResponse({ type: ContributionPageResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  async list(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: ListContributionsQueryDto,
  ): Promise<ContributionPageResponseDto> {
    try {
      const page = await this.listContributionsUseCase.execute({
        userId: principal.userId,
        from: query.from ?? null,
        to: query.to ?? null,
        projectId: query.projectId ?? null,
        goalId: query.goalId ?? null,
        limit: query.limit ?? 25,
        after: query.cursor ? parseContributionCursor(query.cursor) : null,
      });
      return ContributionPageResponseDto.from(page);
    } catch (error) {
      throw toApiError(error);
    }
  }

  @Get('total')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getContributionTotal',
    description:
      'Minutes and entries of every Contribution the filters match, with the range applied (FR-023).',
  })
  @ApiOkResponse({ type: ContributionTotalResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  async getContributionTotal(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: GetContributionTotalQueryDto,
  ): Promise<ContributionTotalResponseDto> {
    try {
      const total = await this.getContributionTotalUseCase.execute({
        userId: principal.userId,
        from: query.from ?? null,
        to: query.to ?? null,
        projectId: query.projectId ?? null,
        goalId: query.goalId ?? null,
        excludeId: query.excludeId ?? null,
      });
      return ContributionTotalResponseDto.from(total);
    } catch (error) {
      throw toApiError(error);
    }
  }

  @Post()
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'createContribution' })
  @ApiCreatedResponse({ type: ContributionResponseDto })
  @ApiOkResponse({
    type: ContributionResponseDto,
    description:
      'A repeat of an earlier create (same requestId): the stored Contribution (ADR-016 §3).',
  })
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
      '`week_finalized` (BR-015), `project_archived`, `goal_archived` or `goal_completed` (BR-014).',
  })
  @ApiUnprocessableEntityResponse({
    type: ApiErrorBody,
    description:
      '`date_in_future` (BR-013), or `goal_not_active_on_date` (BR-014).',
  })
  async create(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: CreateContributionRequestDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ContributionResponseDto> {
    try {
      const { contribution, created } =
        await this.createContributionUseCase.execute({
          userId: principal.userId,
          goalId: body.goalId,
          date: body.date,
          durationMinutes: body.durationMinutes,
          note: body.note ?? null,
          requestId: body.requestId,
        });
      res.status(created ? 201 : 200);
      return ContributionResponseDto.from(contribution);
    } catch (error) {
      throw toApiError(error);
    }
  }

  @Patch(':id')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'updateContribution',
    description:
      'Changes date, duration and note, conditional on `version` (FR-024, ADR-012); the Goal never changes.',
  })
  @ApiOkResponse({ type: ContributionResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Contribution belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`contribution_not_found`.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`week_finalized` (BR-015), `project_archived`, `goal_archived`, `goal_completed` (BR-014, D-05-16) or `stale_write` (ADR-012).',
  })
  @ApiUnprocessableEntityResponse({
    type: ApiErrorBody,
    description:
      '`date_in_future` (BR-013), or `goal_not_active_on_date` (BR-014).',
  })
  async update(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: ContributionIdParamDto,
    @Body() body: UpdateContributionRequestDto,
  ): Promise<ContributionResponseDto> {
    try {
      const contribution = await this.updateContributionUseCase.execute({
        userId: principal.userId,
        contributionId: params.id,
        date: body.date,
        durationMinutes: body.durationMinutes,
        note: body.note ?? null,
        version: body.version,
      });
      return ContributionResponseDto.from(contribution);
    } catch (error) {
      throw toApiError(error);
    }
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'deleteContribution',
    description:
      'Hard-deletes the Contribution; no body and no `version` (FR-025, D-04-03).',
  })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiForbiddenResponse({
    type: ApiErrorBody,
    description:
      '`forbidden`: the Contribution belongs to another Workspace (ADR-011).',
  })
  @ApiNotFoundResponse({
    type: ApiErrorBody,
    description: '`contribution_not_found`, also for a repeated delete.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`week_finalized` (BR-015), `project_archived`, `goal_archived`, `goal_completed` (BR-014, D-05-16) or `stale_write` (ADR-016).',
  })
  async remove(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: ContributionIdParamDto,
  ): Promise<void> {
    try {
      await this.deleteContributionUseCase.execute({
        userId: principal.userId,
        contributionId: params.id,
      });
    } catch (error) {
      throw toApiError(error);
    }
  }
}

/** One mapping for every Contribution endpoint (D-04-20): the same refusal answers the same way. */
function toApiError(error: unknown): unknown {
  if (error instanceof ContributionDateInFutureError) {
    return new ApiErrorException(422, 'date_in_future');
  }
  if (error instanceof WeekFinalizedError) {
    return new ApiErrorException(409, 'week_finalized');
  }
  if (error instanceof WorkspaceResourceNotFoundError) {
    return new ApiErrorException(
      404,
      error.resourceType === 'contribution'
        ? 'contribution_not_found'
        : 'goal_not_found',
    );
  }
  if (error instanceof StaleContributionWriteError) {
    return new ApiErrorException(409, 'stale_write');
  }
  if (error instanceof WorkspaceAccessDeniedError) {
    return new ApiErrorException(403, 'forbidden');
  }
  if (error instanceof GoalProjectArchivedError) {
    return new ApiErrorException(409, 'project_archived');
  }
  if (error instanceof GoalArchivedError) {
    return new ApiErrorException(409, 'goal_archived');
  }
  if (error instanceof GoalCompletedError) {
    return new ApiErrorException(409, 'goal_completed');
  }
  if (error instanceof GoalNotActiveOnDateError) {
    return new ApiErrorException(422, 'goal_not_active_on_date');
  }
  return error;
}
