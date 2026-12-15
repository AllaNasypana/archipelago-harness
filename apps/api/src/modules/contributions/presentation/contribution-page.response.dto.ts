import { ApiProperty } from '@nestjs/swagger';
import { pageOf, type Page } from '../../../common/page.js';
import type { ContributionListItem } from '../application/list-contributions.js';

export class ContributionGoalDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  archived!: boolean;

  @ApiProperty()
  completed!: boolean;
}

export class ContributionProjectDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  archived!: boolean;
}

export class ContributionListItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, format: 'date' })
  date!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 1440 })
  durationMinutes!: number;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ type: 'integer' })
  version!: number;

  @ApiProperty({ type: ContributionGoalDto })
  goal!: ContributionGoalDto;

  @ApiProperty({ type: ContributionProjectDto })
  project!: ContributionProjectDto;

  @ApiProperty({
    description: 'Whether the week of `date` is finalized (BR-015).',
  })
  weekFinalized!: boolean;
}

export class ContributionPageResponseDto extends pageOf(
  ContributionListItemDto,
  'ContributionPageResponseDto',
) {
  static from(page: Page<ContributionListItem>): ContributionPageResponseDto {
    return Object.assign(new ContributionPageResponseDto(), {
      items: page.items.map((item) =>
        Object.assign(new ContributionListItemDto(), {
          id: item.id,
          date: item.date,
          durationMinutes: item.durationMinutes,
          note: item.note,
          version: item.version,
          goal: item.goal,
          project: item.project,
          weekFinalized: item.weekFinalized,
        }),
      ),
      nextCursor: page.nextCursor,
    });
  }
}
