import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOperation,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../../common/api-error.js';
import { SignIn } from '../application/sign-in.js';
import { InvalidCredentialsError } from '../domain/errors.js';
import { SignInRequestDto } from './sign-in.request.dto.js';
import { SignInResponseDto } from './sign-in.response.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly signIn: SignIn) {}

  @Post('sign-in')
  @HttpCode(200)
  @ApiOperation({ operationId: 'signIn' })
  @ApiOkResponse({ type: SignInResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorBody })
  @ApiUnauthorizedResponse({ type: ApiErrorBody })
  async signInWithPassword(
    @Body() body: SignInRequestDto,
  ): Promise<SignInResponseDto> {
    try {
      const result = await this.signIn.execute(body);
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
      throw error;
    }
  }
}
