import {
  Controller,
  Get,
  Header,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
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
import { GetDashboard } from '../application/get-dashboard.js';
import { GetWeekAttention } from '../application/get-week-attention.js';
import { DashboardQueryDto } from './dashboard.query.dto.js';
import { DashboardResponseDto } from './dashboard.response.dto.js';
import { WeekAttentionParamsDto } from './week-attention.params.dto.js';
import { WeekAttentionResponseDto } from './week-attention.response.dto.js';

const NO_STORE = {
  'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
};
const SESSION_CODES =
  '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.';

@ApiTags('analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly getWeekAttentionUseCase: GetWeekAttention,
    private readonly getDashboardUseCase: GetDashboard,
  ) {}

  @Get('dashboard')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getDashboard',
    description:
      'The current or the previous week: its finalization, Tracked Time and, against the Original and the Current version, Focus and Unplanned Attention, each deviation and at most four insights, unrounded; `original` and `current` are null for No Confirmed Plan (FR-034, FR-035, FR-037, BR-024, BR-025, BR-027).',
  })
  @ApiOkResponse({ type: DashboardResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getDashboard(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardResponseDto> {
    return DashboardResponseDto.from(
      await this.getDashboardUseCase.execute({
        userId: principal.userId,
        period: query.period ?? 'current',
      }),
    );
  }

  @Get('weeks/:week/attention')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getWeekAttention',
    description:
      "Tracked minutes of a week, each Goal's minutes and, against the Original and the Current version, Focus and Unplanned as exact minutes and unrounded shares; `original` and `current` are null for No Confirmed Plan and every share is null without tracked minutes (FR-033, BR-024, BR-025, BR-026).",
  })
  @ApiOkResponse({ type: WeekAttentionResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getWeekAttention(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeekAttentionParamsDto,
  ): Promise<WeekAttentionResponseDto> {
    return WeekAttentionResponseDto.from(
      await this.getWeekAttentionUseCase.execute({
        userId: principal.userId,
        week: params.week,
      }),
    );
  }
}
