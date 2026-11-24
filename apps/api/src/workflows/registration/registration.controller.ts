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
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../common/api-error.js';
import {
  EmailAlreadyRegisteredError,
  ThrottledError,
  clientKeyFrom,
} from '../../modules/identity/contracts/index.js';
import { RegisterAccount } from './register-account.js';
import { RegisterRequestDto } from './register.request.dto.js';
import { RegisterResponseDto } from './register.response.dto.js';

@ApiTags('auth')
@Controller('auth')
export class RegistrationController {
  private readonly logger = new Logger(RegistrationController.name);

  constructor(private readonly registerAccount: RegisterAccount) {}

  @Post('register')
  @HttpCode(201)
  @ApiOperation({ operationId: 'register' })
  @ApiCreatedResponse({ type: RegisterResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiConflictResponse({
    type: ApiErrorBody,
    description: '`email_already_registered`.',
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
  async register(
    @Body() body: RegisterRequestDto,
    @Headers('x-client-ip') clientIp?: string,
  ): Promise<RegisterResponseDto> {
    try {
      const { userId, credentials } = await this.registerAccount.execute({
        fullName: body.fullName,
        email: body.email,
        password: body.password,
        timeZone: body.timeZone,
        locale: body.locale,
        clientKey: clientKeyFrom(clientIp),
      });
      this.logger.log('user registered', { userId });
      return {
        accessToken: credentials.accessToken,
        accessTokenExpiresAt: credentials.accessTokenExpiresAt.toISOString(),
        refreshToken: credentials.refreshToken,
        sessionExpiresAt: credentials.sessionExpiresAt.toISOString(),
      };
    } catch (error) {
      if (error instanceof EmailAlreadyRegisteredError) {
        throw new ApiErrorException(409, 'email_already_registered');
      }
      if (error instanceof ThrottledError) {
        this.logger.warn('registration throttled', {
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
