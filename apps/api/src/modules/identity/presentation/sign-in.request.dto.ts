import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';
import { MaxUtf16Length } from '../../../common/utf16-length.js';

// FR-002, PWD-02: presence and a transport bound only; no email syntax or password policy here.
const TRANSPORT_MAX_LENGTH = 1024;

export class SignInRequestDto {
  @ApiProperty({ maxLength: TRANSPORT_MAX_LENGTH })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxUtf16Length(TRANSPORT_MAX_LENGTH)
  email!: string;

  /** Never trimmed or normalized (ADR-009). */
  @ApiProperty({ maxLength: TRANSPORT_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxUtf16Length(TRANSPORT_MAX_LENGTH)
  password!: string;
}
