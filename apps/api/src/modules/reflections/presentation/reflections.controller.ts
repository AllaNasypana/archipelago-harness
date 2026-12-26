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
import { ApiErrorBody, ApiErrorException } from '../../../common/api-error.js';
import {
  CurrentPrincipal,
  SessionGuard,
  type AuthenticatedPrincipal,
} from '../../identity/contracts/index.js';
import { GetWeekReview } from '../application/get-week-review.js';
import { ListPastWeeks } from '../application/list-past-weeks.js';
import { parsePastWeekCursor } from '../application/past-week-cursor.js';
import { WeekNotReviewableError } from '../domain/errors.js';
import { ListPastWeeksQueryDto } from './list-past-weeks.query.dto.js';
import { PastWeekPageResponseDto } from './past-week.response.dto.js';
import { WeekReviewParamsDto } from './week-review.params.dto.js';
import { WeekReviewResponseDto } from './week-review.response.dto.js';

const NO_STORE = {
  'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
};
const SESSION_CODES =
  '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.';

@ApiTags('reflections')
@Controller('reflections')
export class ReflectionsController {
  constructor(
    private readonly listPastWeeksUseCase: ListPastWeeks,
    private readonly getWeekReviewUseCase: GetWeekReview,
  ) {}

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

  @Get('weeks/:week')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getWeekReview',
    description:
      'One past week since the first week of use: its status, Tracked Time, attention against the Original and the Current Plan, the time by Goal and day, and the Goals’ progress at its start and end (FR-041, BR-027, BR-030).',
  })
  @ApiOkResponse({ type: WeekReviewResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getWeekReview(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeekReviewParamsDto,
  ): Promise<WeekReviewResponseDto> {
    try {
      return WeekReviewResponseDto.from(
        await this.getWeekReviewUseCase.execute({
          userId: principal.userId,
          week: params.week,
        }),
      );
    } catch (error) {
      if (error instanceof WeekNotReviewableError) {
        throw new ApiErrorException(400, 'validation_failed', {
          week: [error.code],
        });
      }
      throw error;
    }
  }
}
