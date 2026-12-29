import {
  Body,
  Controller,
  HttpCode,
  Param,
  Post,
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
import { ApiErrorBody, ApiErrorException } from '../../common/api-error.js';
import {
  CurrentPrincipal,
  SessionGuard,
  type AuthenticatedPrincipal,
} from '../../modules/identity/contracts/index.js';
import {
  PastWeekResponseDto,
  WeekNotReviewableError,
  WeekReviewChangedError,
  WeekReviewParamsDto,
} from '../../modules/reflections/contracts/index.js';
import { FinalizeWeek } from './finalize-week.js';
import { FinalizeWeekRequestDto } from './finalize-week.request.dto.js';

@ApiTags('reflections')
@Controller('reflections')
export class WeekFinalizationController {
  constructor(private readonly finalizeWeekUseCase: FinalizeWeek) {}

  @Post('weeks/:week/finalize')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'finalizeWeek',
    description:
      'Finalizes one past week since the first week of use. It takes the confirmed versions of the review and the answers, cannot be undone, and a repeat answers the first time and changes nothing (FR-043, BR-028, BR-029).',
  })
  @ApiOkResponse({ type: PastWeekResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description:
      '`week_review_changed`: the review or the answers are no longer the confirmed ones.',
  })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  async finalize(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param() params: WeekReviewParamsDto,
    @Body() body: FinalizeWeekRequestDto,
  ): Promise<PastWeekResponseDto> {
    try {
      return PastWeekResponseDto.from(
        await this.finalizeWeekUseCase.execute({
          userId: principal.userId,
          week: params.week,
          confirmation: body,
        }),
      );
    } catch (error) {
      if (error instanceof WeekNotReviewableError) {
        throw new ApiErrorException(400, 'validation_failed', {
          week: [error.code],
        });
      }
      if (error instanceof WeekReviewChangedError) {
        throw new ApiErrorException(409, error.code);
      }
      throw error;
    }
  }
}
