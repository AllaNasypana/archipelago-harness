import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { CreateProjectRequestDto } from './create-project.request.dto.js';

/** The `version` the client read (ADR-012); a PostgreSQL `integer` bounds it. */
export class UpdateProjectRequestDto extends CreateProjectRequestDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2147483647 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  version!: number;
}
