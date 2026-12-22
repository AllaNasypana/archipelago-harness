import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class ImpactProjectParamsDto {
  @IsUUID()
  @ApiProperty({ format: 'uuid' })
  projectId!: string;
}

export class ImpactGoalParamsDto {
  @IsUUID()
  @ApiProperty({ format: 'uuid' })
  goalId!: string;
}
