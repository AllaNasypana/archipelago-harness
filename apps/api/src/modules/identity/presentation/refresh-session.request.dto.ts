import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { MaxUtf16Length } from '../../../common/utf16-length.js';

const TRANSPORT_MAX_LENGTH = 1024;

export class RefreshSessionRequestDto {
  /** Never trimmed: it is looked up by hash exactly as sent. */
  @ApiProperty({ maxLength: TRANSPORT_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxUtf16Length(TRANSPORT_MAX_LENGTH)
  refreshToken!: string;
}
