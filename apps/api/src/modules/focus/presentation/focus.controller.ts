import {
  Body,
  Controller,
  Get,
  Header,
  Param,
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
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../../common/api-error.js';
import {
  CurrentPrincipal,
  SessionGuard,
  type AuthenticatedPrincipal,
} from '../../identity/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { ConfirmFirstPlan } from '../application/confirm-first-plan.js';
import { GetWeekPlanningState } from '../application/get-week-planning-state.js';
import { StalePlanWriteError } from '../domain/errors.js';
import { ConfirmWeeklyPlanRequestDto } from './confirm-weekly-plan.request.dto.js';
import { WeekPlanningStateQueryDto } from './week-planning-state.query.dto.js';
import { WeekPlanningStateResponseDto } from './week-planning-state.response.dto.js';
import { WeeklyPlanParamsDto } from './weekly-plan.params.dto.js';
import { WeeklyPlanResponseDto } from './weekly-plan.response.dto.js';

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
  ) {}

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

  @Post('plans/:week')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'confirmWeeklyPlan',
    description:
      'Confirms the first plan of a week: version 1, Original and Current Plan (BR-019, BR-020, D41).',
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
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`stale_write`: the week already has a plan (ADR-012, D-06-09).',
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
}

function toApiError(error: unknown): unknown {
  if (error instanceof WorkspaceResourceNotFoundError) {
    return new ApiErrorException(404, 'goal_not_found');
  }
  if (error instanceof WorkspaceAccessDeniedError) {
    return new ApiErrorException(403, 'forbidden');
  }
  if (error instanceof StalePlanWriteError) {
    return new ApiErrorException(409, 'stale_write');
  }
  return error;
}
