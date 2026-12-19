import { Controller, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../common/api-error.js';
import {
  CurrentPrincipal,
  SessionGuard,
  type AuthenticatedPrincipal,
} from '../../modules/identity/contracts/index.js';
import {
  ProjectIdParamDto,
  ProjectResponseDto,
} from '../../modules/projects/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../modules/workspaces/contracts/index.js';
import { ArchiveProject } from './archive-project.js';
import { RestoreProject } from './restore-project.js';

@ApiTags('projects')
@Controller('projects')
export class ProjectArchivingController {
  constructor(
    private readonly archiveProjectUseCase: ArchiveProject,
    private readonly restoreProjectUseCase: RestoreProject,
  ) {}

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
