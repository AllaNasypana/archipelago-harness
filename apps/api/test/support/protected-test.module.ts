import { Controller, Get, Module, UseGuards } from '@nestjs/common';
import {
  CurrentPrincipal,
  SessionGuard,
  type AuthenticatedPrincipal,
} from '../../src/modules/identity/contracts/index.js';
import { IdentityModule } from '../../src/modules/identity/identity.module.js';

export const BOOM_SECRET = 'boom-S3cret-pw';
export const BOOM_EMAIL = 'boom@test.archipelago.local';

/** How often a protected handler ran; a refused request must leave it at 0. */
export const reached = { count: 0 };

@Controller('test')
class ProtectedTestController {
  @Get('protected')
  @UseGuards(SessionGuard)
  protectedRoute(@CurrentPrincipal() principal: AuthenticatedPrincipal) {
    reached.count += 1;
    return { userId: principal.userId };
  }

  @Get('boom')
  boom(): never {
    throw new Error(`${BOOM_SECRET} ${BOOM_EMAIL}`);
  }
}

/** Test-only (A3): the first consumer of the identity contract. Never part of AppModule. */
@Module({ imports: [IdentityModule], controllers: [ProtectedTestController] })
export class ProtectedTestModule {}
