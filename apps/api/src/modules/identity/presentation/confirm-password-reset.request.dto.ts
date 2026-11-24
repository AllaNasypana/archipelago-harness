import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import {
  MaxUtf16Length,
  MinUtf16Length,
} from '../../../common/utf16-length.js';
import {
  MatchesPassword,
  MeetsPasswordPolicy,
} from './account-field.validators.js';

const TRANSPORT_MAX_LENGTH = 1024;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

export class ConfirmPasswordResetRequestDto {
  /** Never trimmed: it is looked up by hash exactly as sent. */
  @ApiProperty({ maxLength: TRANSPORT_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxUtf16Length(TRANSPORT_MAX_LENGTH)
  token!: string;

  @ApiProperty({
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_LENGTH,
  })
  @IsString()
  @MinUtf16Length(PASSWORD_MIN_LENGTH)
  @MaxUtf16Length(PASSWORD_MAX_LENGTH)
  @MeetsPasswordPolicy()
  password!: string;

  @ApiProperty()
  @IsString()
  @MatchesPassword()
  passwordConfirmation!: string;
}
