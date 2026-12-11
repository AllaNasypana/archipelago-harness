import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class ContributionIdParamDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;
}
