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
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../common/api-error.js';
import {
  GoogleSignInFailedError,
  ThrottledError,
  clientKeyFrom,
} from '../../modules/identity/contracts/index.js';
import { ContinueWithGoogle } from './continue-with-google.js';
import { GoogleSignInRequestDto } from './google-sign-in.request.dto.js';
import { GoogleSignInResponseDto } from './google-sign-in.response.dto.js';

@ApiTags('auth')
@Controller('auth/google')
export class GoogleSignInController {
  private readonly logger = new Logger(GoogleSignInController.name);

  constructor(private readonly continueWithGoogle: ContinueWithGoogle) {}

  @Post('sign-in')
  @HttpCode(200)
  @ApiOperation({ operationId: 'signInWithGoogle' })
  @ApiOkResponse({ type: GoogleSignInResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({
    type: ApiErrorBody,
    description: '`google_sign_in_failed`.',
  })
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
  async signIn(
    @Body() body: GoogleSignInRequestDto,
    @Headers('x-client-ip') clientIp?: string,
  ): Promise<GoogleSignInResponseDto> {
    try {
      const { userId, isNewAccount, credentials } =
        await this.continueWithGoogle.execute({
          code: body.code,
          codeVerifier: body.codeVerifier,
          nonce: body.nonce,
          timeZone: body.timeZone,
          locale: body.locale,
          clientKey: clientKeyFrom(clientIp),
        });
      this.logger.log(
        isNewAccount
          ? 'user registered with google'
          : 'user signed in with google',
        { userId },
      );
      return {
        accessToken: credentials.accessToken,
        accessTokenExpiresAt: credentials.accessTokenExpiresAt.toISOString(),
        refreshToken: credentials.refreshToken,
        sessionExpiresAt: credentials.sessionExpiresAt.toISOString(),
        isNewAccount,
      };
    } catch (error) {
      if (error instanceof GoogleSignInFailedError) {
        this.logger.warn('google sign-in refused', { reason: error.reason });
        throw new ApiErrorException(401, 'google_sign_in_failed');
      }
      if (error instanceof ThrottledError) {
        this.logger.warn('google sign-in throttled', {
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
