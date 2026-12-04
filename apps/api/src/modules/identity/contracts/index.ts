export type { AuthenticatedPrincipal } from '../application/authenticate-access-token.js';
export { SessionGuard } from '../presentation/session.guard.js';
export { CurrentPrincipal } from '../presentation/current-principal.decorator.js';
export {
  AccountRegistration,
  USER_REGISTERED_EVENT,
  type PendingAccount,
  type RegisteredAccount,
  type RegistrationCredentials,
  type RegistrationDetails,
} from '../application/account-registration.js';
export {
  GoogleSignIn,
  type CreatedGoogleAccount,
  type PendingGoogleSignIn,
  type SignedInAccount,
} from '../application/google-sign-in.js';
export {
  EmailAlreadyRegisteredError,
  GoogleSignInFailedError,
  ThrottledError,
} from '../domain/errors.js';
export { clientKeyFrom } from '../presentation/client-key.js';
export {
  IsEmailAddress,
  MatchesPassword,
  MeetsPasswordPolicy,
  NoControlCharacters,
} from '../presentation/account-field.validators.js';
