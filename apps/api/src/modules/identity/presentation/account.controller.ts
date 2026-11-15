import { Controller, Get, Header, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorBody, ApiErrorException } from '../../../common/api-error.js';
import type { AuthenticatedPrincipal } from '../application/authenticate-access-token.js';
import { GetAccount } from '../application/get-account.js';
import { SessionInvalidError } from '../domain/errors.js';
import { AccountResponseDto } from './account.response.dto.js';
import { CurrentPrincipal } from './current-principal.decorator.js';
import { SessionGuard } from './session.guard.js';

@ApiTags('account')
@Controller('account')
export class AccountController {
  constructor(private readonly getAccountUseCase: GetAccount) {}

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
