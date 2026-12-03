import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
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
import { CreateGoal } from '../application/create-goal.js';
import { GetGoal } from '../application/get-goal.js';
import {
  GoalNameTakenError,
  GoalProjectArchivedError,
} from '../domain/errors.js';
import { CreateGoalRequestDto } from './create-goal.request.dto.js';
import { GoalIdParamDto } from './goal-id.param.dto.js';
import {
  GoalDetailsResponseDto,
  GoalResponseDto,
} from './goal.response.dto.js';

@ApiTags('goals')
@Controller('goals')
export class GoalsController {
  constructor(
    private readonly createGoalUseCase: CreateGoal,
    private readonly getGoalUseCase: GetGoal,
  ) {}

  @Get(':id')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getGoal' })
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
  async get(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: GoalIdParamDto,
  ): Promise<GoalDetailsResponseDto> {
    try {
      const goal = await this.getGoalUseCase.execute({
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
      throw error;
    }
  }
}
