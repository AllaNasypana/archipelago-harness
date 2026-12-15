import { ApiProperty } from '@nestjs/swagger';

/** The revision of the caller's Workspace (D-05-20): compare two values for equality only. */
export class WorkspaceRevisionResponseDto {
  @ApiProperty({ type: String, pattern: '^[0-9]+$', example: '42' })
  revision!: string;

  static from(result: { revision: string }): WorkspaceRevisionResponseDto {
    const dto = new WorkspaceRevisionResponseDto();
    dto.revision = result.revision;
    return dto;
  }
}
