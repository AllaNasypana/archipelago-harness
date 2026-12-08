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
import { GetToday } from '../application/get-today.js';
import { GetWeekOfDate } from '../application/get-week-of-date.js';
import { WeekOfQueryDto } from './week-of.query.dto.js';
import { TodayResponseDto, WeekResponseDto } from './week.response.dto.js';

const NO_STORE = {
  'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
};
const SESSION_CODES =
  '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.';

@ApiTags('weeks')
@Controller('weeks')
export class WeeksController {
  constructor(
    private readonly getTodayUseCase: GetToday,
    private readonly getWeekOfDateUseCase: GetWeekOfDate,
  ) {}

  @Get('today')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getToday' })
  @ApiOkResponse({ type: TodayResponseDto, headers: NO_STORE })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getToday(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ): Promise<TodayResponseDto> {
    return TodayResponseDto.from(
      await this.getTodayUseCase.execute({ userId: principal.userId }),
    );
  }

  @Get('of')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getWeekOfDate' })
  @ApiOkResponse({ type: WeekResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getWeekOfDate(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: WeekOfQueryDto,
  ): Promise<WeekResponseDto> {
    return WeekResponseDto.from(
      await this.getWeekOfDateUseCase.execute({
        userId: principal.userId,
        date: query.date,
      }),
    );
  }
}
