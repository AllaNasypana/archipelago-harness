import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Logger,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiHeader,
  ApiOperation,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../../common/api-error.js';
import { SignIn } from '../application/sign-in.js';
import { InvalidCredentialsError, ThrottledError } from '../domain/errors.js';
import { clientKeyFrom } from './client-key.js';
import { SignInRequestDto } from './sign-in.request.dto.js';
import { SignInResponseDto } from './sign-in.response.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly signIn: SignIn) {}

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
}
