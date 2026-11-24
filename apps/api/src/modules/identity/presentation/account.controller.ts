import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  Logger,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../../common/api-error.js';
import type { AuthenticatedPrincipal } from '../application/authenticate-access-token.js';
import { GetAccount } from '../application/get-account.js';
import { RequestVerificationEmail } from '../application/request-verification-email.js';
import {
  EmailAlreadyVerifiedError,
  SessionInvalidError,
  ThrottledError,
  VerificationEmailCooldownError,
} from '../domain/errors.js';
import { AccountResponseDto } from './account.response.dto.js';
import { clientKeyFrom } from './client-key.js';
import { CurrentPrincipal } from './current-principal.decorator.js';
import { RequestVerificationEmailDto } from './request-verification-email.request.dto.js';
import { SessionGuard } from './session.guard.js';

@ApiTags('account')
@Controller('account')
export class AccountController {
  private readonly logger = new Logger(AccountController.name);

  constructor(
    private readonly getAccountUseCase: GetAccount,
    private readonly requestVerificationEmailUseCase: RequestVerificationEmail,
  ) {}

  @Post('verification-email')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'requestVerificationEmail' })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description: '`email_already_verified`.',
  })
  @ApiHeader({
    name: 'X-Client-Ip',
    required: false,
    description:
      'Network origin of the end user, set by the trusted BFF; a missing or invalid value shares one "unknown" client bucket.',
  })
  @ApiTooManyRequestsResponse({
    type: ApiErrorBody,
    description:
      'Resend cooldown or throttle wait; retry after the given seconds.',
    headers: {
      'Retry-After': {
        description: 'Seconds to wait before the next attempt.',
        schema: { type: 'integer', minimum: 1 },
      },
    },
  })
  async requestVerificationEmail(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: RequestVerificationEmailDto,
    @Headers('x-client-ip') clientIp?: string,
  ): Promise<void> {
    try {
      await this.requestVerificationEmailUseCase.execute({
        userId: principal.userId,
        clientKey: clientKeyFrom(clientIp),
        locale: body.locale,
      });
      this.logger.log('verification email requested', {
        userId: principal.userId,
      });
    } catch (error) {
      if (error instanceof SessionInvalidError) {
        throw new ApiErrorException(401, 'session_invalid');
      }
      if (error instanceof EmailAlreadyVerifiedError) {
        throw new ApiErrorException(409, 'email_already_verified');
      }
      if (error instanceof VerificationEmailCooldownError) {
        throw this.rateLimited(error.retryAfterSeconds);
      }
      if (error instanceof ThrottledError) {
        this.logger.warn('verification resend throttled', {
          userId: principal.userId,
          scope: error.scope,
          failureCount: error.failureCount,
          retryAfterSeconds: error.retryAfterSeconds,
        });
        throw this.rateLimited(error.retryAfterSeconds);
      }
      throw error;
    }
  }

  private rateLimited(retryAfterSeconds: number): ApiErrorException {
    return new ApiErrorException(429, 'rate_limited', undefined, {
      'Retry-After': String(retryAfterSeconds),
    });
  }

  @Get()
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getAccount' })
  @ApiOkResponse({
    type: AccountResponseDto,
    headers: {
      'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
    },
  })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the absolute or idle limit; `session_invalid` otherwise.',
  })
  async getAccount(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
  ): Promise<AccountResponseDto> {
    try {
      return await this.getAccountUseCase.execute(principal.userId);
    } catch (error) {
      if (error instanceof SessionInvalidError) {
        throw new ApiErrorException(401, 'session_invalid');
      }
      throw error;
    }
  }
}
