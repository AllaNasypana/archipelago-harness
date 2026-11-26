import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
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
import { CreateProject } from '../application/create-project.js';
import { ProjectNameTakenError } from '../domain/errors.js';
import { CreateProjectRequestDto } from './create-project.request.dto.js';
import { ProjectResponseDto } from './project.response.dto.js';

@ApiTags('projects')
@Controller('projects')
export class ProjectsController {
  constructor(private readonly createProjectUseCase: CreateProject) {}

  @Post()
  @HttpCode(201)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'createProject' })
  @ApiCreatedResponse({ type: ProjectResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description: '`project_name_taken` (PRJ-BR-009), with `fieldErrors.name`.',
  })
  async create(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: CreateProjectRequestDto,
  ): Promise<ProjectResponseDto> {
    try {
      const project = await this.createProjectUseCase.execute({
        userId: principal.userId,
        name: body.name,
        description: body.description ?? null,
        priority: body.priority,
      });
      return ProjectResponseDto.from(project);
    } catch (error) {
      if (error instanceof ProjectNameTakenError) {
        throw new ApiErrorException(409, 'project_name_taken', {
          name: ['project_name_taken'],
        });
      }
      throw error;
    }
  }
}
