import { Controller, Get, Header, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorBody } from '../../../common/api-error.js';
import {
  CurrentPrincipal,
  SessionGuard,
  type AuthenticatedPrincipal,
} from '../../identity/contracts/index.js';
import { GetWorkspaceRevision } from '../application/get-workspace-revision.js';
import { WorkspaceRevisionResponseDto } from './workspace-revision.response.dto.js';

const NO_STORE = {
  'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
};
const SESSION_CODES =
  '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.';

@ApiTags('workspace')
@Controller('workspace')
export class WorkspaceController {
  constructor(private readonly getWorkspaceRevision: GetWorkspaceRevision) {}

  @Get('revision')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getWorkspaceRevision' })
  @ApiOkResponse({ type: WorkspaceRevisionResponseDto, headers: NO_STORE })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getRevision(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ): Promise<WorkspaceRevisionResponseDto> {
    return WorkspaceRevisionResponseDto.from(
      await this.getWorkspaceRevision.execute({ userId: principal.userId }),
    );
  }
}
