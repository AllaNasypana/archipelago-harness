import {
  Body,
  Controller,
  Header,
  Headers,
  HttpCode,
  Logger,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiOperation,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../../common/api-error.js';
import { RefreshSession } from '../application/refresh-session.js';
import { SignIn } from '../application/sign-in.js';
import { SignOut } from '../application/sign-out.js';
import {
  InvalidCredentialsError,
  SessionExpiredError,
  SessionInvalidError,
  ThrottledError,
} from '../domain/errors.js';
import { clientKeyFrom } from './client-key.js';
import { RefreshSessionRequestDto } from './refresh-session.request.dto.js';
import { SignInRequestDto } from './sign-in.request.dto.js';
import { SignInResponseDto } from './sign-in.response.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly signIn: SignIn,
    private readonly refreshSession: RefreshSession,
    private readonly signOutSession: SignOut,
  ) {}

  @Post('sign-in')
  @HttpCode(200)
  @ApiOperation({ operationId: 'signIn' })
  @ApiOkResponse({ type: SignInResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody })
  @ApiHeader({
    name: 'X-Client-Ip',
    required: false,
    description:
      'Network origin of the end user, set by the trusted BFF; a missing or invalid value shares one "unknown" client bucket.',
  })
  @ApiTooManyRequestsResponse({
    type: ApiErrorBody,
    description: 'Too many failed attempts; retry after the given seconds.',
    headers: {
      'Retry-After': {
        description: 'Seconds to wait before the next attempt.',
        schema: { type: 'integer', minimum: 1 },
      },
    },
  })
  async signInWithPassword(
    @Body() body: SignInRequestDto,
    @Headers('x-client-ip') clientIp?: string,
  ): Promise<SignInResponseDto> {
    try {
      const result = await this.signIn.execute({
        email: body.email,
        password: body.password,
        clientKey: clientKeyFrom(clientIp),
      });
      return {
        accessToken: result.accessToken,
        accessTokenExpiresAt: result.accessTokenExpiresAt.toISOString(),
        refreshToken: result.refreshToken,
        sessionExpiresAt: result.sessionExpiresAt.toISOString(),
      };
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        throw new ApiErrorException(401, 'invalid_credentials');
      }
      if (error instanceof ThrottledError) {
        this.logger.warn('sign-in throttled', {
          scope: error.scope,
          failureCount: error.failureCount,
          retryAfterSeconds: error.retryAfterSeconds,
        });
        throw new ApiErrorException(429, 'rate_limited', undefined, {
          'Retry-After': String(error.retryAfterSeconds),
        });
      }
      throw error;
    }
  }

  @Post('refresh')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ operationId: 'refreshSession' })
  @ApiOkResponse({
    type: SignInResponseDto,
    headers: {
      'Cache-Control': {
        schema: { type: 'string', enum: ['no-store'] },
      },
    },
  })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description:
      '`session_expired` past the 30-day absolute or 7-day idle limit; `session_invalid` for an unknown, used, revoked or superseded refresh token.',
  })
  async refresh(
    @Body() body: RefreshSessionRequestDto,
  ): Promise<SignInResponseDto> {
    try {
      const result = await this.refreshSession.execute({
        refreshToken: body.refreshToken,
      });
      return {
        accessToken: result.accessToken,
        accessTokenExpiresAt: result.accessTokenExpiresAt.toISOString(),
        refreshToken: result.refreshToken,
        sessionExpiresAt: result.sessionExpiresAt.toISOString(),
      };
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        throw new ApiErrorException(401, 'session_expired');
      }
      if (error instanceof SessionInvalidError) {
        throw new ApiErrorException(401, 'session_invalid');
      }
      throw error;
    }
  }

  @Post('sign-out')
  @HttpCode(204)
  @ApiOperation({ operationId: 'signOut' })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ type: ApiErrorBody })
  async signOut(@Body() body: RefreshSessionRequestDto): Promise<void> {
    const result = await this.signOutSession.execute({
      refreshToken: body.refreshToken,
    });
    if (result)
      this.logger.log('session signed out', { userId: result.userId });
  }
}
