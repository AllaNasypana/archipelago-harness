import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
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
import { WeekFinalizedError } from '../../weeks/contracts/index.js';
import { GetWeekAnswers } from '../application/get-week-answers.js';
import { GetWeekReview } from '../application/get-week-review.js';
import { ListPastWeeks } from '../application/list-past-weeks.js';
import { parsePastWeekCursor } from '../application/past-week-cursor.js';
import { SaveWeekAnswers } from '../application/save-week-answers.js';
import {
  StaleAnswersWriteError,
  WeekNotReviewableError,
} from '../domain/errors.js';
import { ListPastWeeksQueryDto } from './list-past-weeks.query.dto.js';
import { PastWeekPageResponseDto } from './past-week.response.dto.js';
import { SaveWeekAnswersRequestDto } from './save-week-answers.request.dto.js';
import { WeekAnswersResponseDto } from './week-answers.response.dto.js';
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
    private readonly getWeekAnswersUseCase: GetWeekAnswers,
    private readonly saveWeekAnswersUseCase: SaveWeekAnswers,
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
      throw toApiError(error);
    }
  }

  @Get('weeks/:week/answers')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getWeekAnswers',
    description:
      'The reflection answers of one past week: three empty strings and `version` 0 before the first save (FR-042, BR-028).',
  })
  @ApiOkResponse({ type: WeekAnswersResponseDto, headers: NO_STORE })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  async getWeekAnswers(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeekReviewParamsDto,
  ): Promise<WeekAnswersResponseDto> {
    try {
      return WeekAnswersResponseDto.from(
        await this.getWeekAnswersUseCase.execute({
          userId: principal.userId,
          week: params.week,
        }),
      );
    } catch (error) {
      throw toApiError(error);
    }
  }

  @Put('weeks/:week/answers')
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'saveWeekAnswers',
    description:
      'Saves the three reflection answers of one past week that is not finalized, exactly as sent, and raises `version` (FR-042, BR-029, BR-031).',
  })
  @ApiOkResponse({ type: WeekAnswersResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody, description: SESSION_CODES })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`week_finalized` (BR-029); `stale_write`: `version` is not the stored one (ADR-012).',
  })
  async saveWeekAnswers(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeekReviewParamsDto,
    @Body() body: SaveWeekAnswersRequestDto,
  ): Promise<WeekAnswersResponseDto> {
    const { version, ...answers } = body;
    try {
      return WeekAnswersResponseDto.from(
        await this.saveWeekAnswersUseCase.execute({
          userId: principal.userId,
          week: params.week,
          version,
          answers,
        }),
      );
    } catch (error) {
      throw toApiError(error);
    }
  }
}

/** The refusals of one week's endpoints; any other error is returned as it is. */
function toApiError(error: unknown): unknown {
  if (error instanceof WeekNotReviewableError) {
    return new ApiErrorException(400, 'validation_failed', {
      week: [error.code],
    });
  }
  if (error instanceof WeekFinalizedError) {
    return new ApiErrorException(409, 'week_finalized');
  }
  if (error instanceof StaleAnswersWriteError) {
    return new ApiErrorException(409, 'stale_write');
  }
  return error;
}
