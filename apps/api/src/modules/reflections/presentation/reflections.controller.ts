import { Controller, Get, Header, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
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
import { ListPastWeeks } from '../application/list-past-weeks.js';
import { parsePastWeekCursor } from '../application/past-week-cursor.js';
import { ListPastWeeksQueryDto } from './list-past-weeks.query.dto.js';
import { PastWeekPageResponseDto } from './past-week.response.dto.js';

const NO_STORE = {
  'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
};
const SESSION_CODES =
  '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.';

@ApiTags('reflections')
@Controller('reflections')
export class ReflectionsController {
  constructor(private readonly listPastWeeksUseCase: ListPastWeeks) {}

  @Get('weeks')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'listPastWeeks',
    description:
      'The past weeks since the first week of use, newest first, each pending or finalized, and the Sunday of the first week (FR-040, BR-028).',
  })
  @ApiOkResponse({ type: PastWeekPageResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async listPastWeeks(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: ListPastWeeksQueryDto,
  ): Promise<PastWeekPageResponseDto> {
    return PastWeekPageResponseDto.from(
      await this.listPastWeeksUseCase.execute({
        userId: principal.userId,
        limit: query.limit ?? 25,
        before:
          query.cursor === undefined ? null : parsePastWeekCursor(query.cursor),
      }),
    );
  }
}
