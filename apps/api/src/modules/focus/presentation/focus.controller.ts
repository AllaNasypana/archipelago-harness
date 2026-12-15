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
import { GetWeekPlanningState } from '../application/get-week-planning-state.js';
import { WeekPlanningStateQueryDto } from './week-planning-state.query.dto.js';
import { WeekPlanningStateResponseDto } from './week-planning-state.response.dto.js';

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
}
