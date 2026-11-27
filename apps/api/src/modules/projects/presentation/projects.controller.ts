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
import { ArchiveProject } from '../application/archive-project.js';
import { RestoreProject } from '../application/restore-project.js';
import { GetProject } from '../application/get-project.js';
import { parseProjectCursor } from '../application/project-cursor.js';
import { ListProjects } from '../application/list-projects.js';
import { CreateProject } from '../application/create-project.js';
import { UpdateProject } from '../application/update-project.js';
import {
  ProjectArchivedError,
  ProjectNameTakenError,
  ProjectStaleWriteError,
} from '../domain/errors.js';
import { CreateProjectRequestDto } from './create-project.request.dto.js';
import { ListProjectsQueryDto } from './list-projects.query.dto.js';
import { ProjectIdParamDto } from './project-id.param.dto.js';
import { ProjectPageResponseDto } from './project-page.response.dto.js';
import { ProjectResponseDto } from './project.response.dto.js';
import { UpdateProjectRequestDto } from './update-project.request.dto.js';

@ApiTags('projects')
@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly createProjectUseCase: CreateProject,
    private readonly listProjectsUseCase: ListProjects,
    private readonly getProjectUseCase: GetProject,
    private readonly updateProjectUseCase: UpdateProject,
    private readonly archiveProjectUseCase: ArchiveProject,
    private readonly restoreProjectUseCase: RestoreProject,
  ) {}

  @Get()
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'listProjects' })
  @ApiOkResponse({ type: ProjectPageResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  async list(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: ListProjectsQueryDto,
  ): Promise<ProjectPageResponseDto> {
    const page = await this.listProjectsUseCase.execute({
      userId: principal.userId,
      status: query.status ?? 'active',
      limit: query.limit ?? 100,
      after: query.cursor ? parseProjectCursor(query.cursor) : null,
    });
    return ProjectPageResponseDto.from(page);
  }

  @Get(':id')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getProject' })
  @ApiOkResponse({ type: ProjectResponseDto })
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
  async get(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: ProjectIdParamDto,
  ): Promise<ProjectResponseDto> {
    try {
      const project = await this.getProjectUseCase.execute({
        userId: principal.userId,
        projectId: params.id,
      });
      return ProjectResponseDto.from(project);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'project_not_found');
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

  @Patch(':id')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'updateProject' })
  @ApiOkResponse({ type: ProjectResponseDto })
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
      '`project_name_taken` (PRJ-BR-009), with `fieldErrors.name`; `project_archived` (PRJ-AC-020); `stale_write` (ADR-012).',
  })
  async update(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: ProjectIdParamDto,
    @Body() body: UpdateProjectRequestDto,
  ): Promise<ProjectResponseDto> {
    try {
      const project = await this.updateProjectUseCase.execute({
        userId: principal.userId,
        projectId: params.id,
        name: body.name,
        description: body.description ?? null,
        priority: body.priority,
        version: body.version,
      });
      return ProjectResponseDto.from(project);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'project_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      if (error instanceof ProjectNameTakenError) {
        throw new ApiErrorException(409, 'project_name_taken', {
          name: ['project_name_taken'],
        });
      }
      if (error instanceof ProjectArchivedError) {
        throw new ApiErrorException(409, 'project_archived');
      }
      if (error instanceof ProjectStaleWriteError) {
        throw new ApiErrorException(409, 'stale_write');
      }
      throw error;
    }
  }

  @Post(':id/archive')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'archiveProject' })
  @ApiOkResponse({ type: ProjectResponseDto })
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
  async archive(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: ProjectIdParamDto,
  ): Promise<ProjectResponseDto> {
    try {
      const project = await this.archiveProjectUseCase.execute({
        userId: principal.userId,
        projectId: params.id,
      });
      return ProjectResponseDto.from(project);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'project_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      throw error;
    }
  }

  @Post(':id/restore')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'restoreProject' })
  @ApiOkResponse({ type: ProjectResponseDto })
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
  async restore(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: ProjectIdParamDto,
  ): Promise<ProjectResponseDto> {
    try {
      const project = await this.restoreProjectUseCase.execute({
        userId: principal.userId,
        projectId: params.id,
      });
      return ProjectResponseDto.from(project);
    } catch (error) {
      if (error instanceof WorkspaceResourceNotFoundError) {
        throw new ApiErrorException(404, 'project_not_found');
      }
      if (error instanceof WorkspaceAccessDeniedError) {
        throw new ApiErrorException(403, 'forbidden');
      }
      throw error;
    }
  }
}
