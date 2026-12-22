import { ApiProperty } from '@nestjs/swagger';

type AffectedWeekRead = { weekStart: string; weekEnd: string };

export class AffectedWeekResponseDto {
  @ApiProperty({ type: String, format: 'date', example: '2026-03-16' })
  weekStart!: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-03-22' })
  weekEnd!: string;
}

function weeksOf(weeks: AffectedWeekRead[]): AffectedWeekResponseDto[] {
  return weeks.map(({ weekStart, weekEnd }) =>
    Object.assign(new AffectedWeekResponseDto(), { weekStart, weekEnd }),
  );
}

/** The Goals an archive takes and the plans it would send to review (BR-009 D43, D45). */
export class ProjectArchiveImpactResponseDto {
  @ApiProperty({ type: 'integer' })
  goalCount!: number;

  @ApiProperty({ type: () => [AffectedWeekResponseDto] })
  weeks!: AffectedWeekResponseDto[];

  static from(read: {
    goalCount: number;
    weeks: AffectedWeekRead[];
  }): ProjectArchiveImpactResponseDto {
    return Object.assign(new ProjectArchiveImpactResponseDto(), {
      goalCount: read.goalCount,
      weeks: weeksOf(read.weeks),
    });
  }
}

export class GoalArchiveImpactResponseDto {
  @ApiProperty({ type: () => [AffectedWeekResponseDto] })
  weeks!: AffectedWeekResponseDto[];

  static from(read: {
    weeks: AffectedWeekRead[];
  }): GoalArchiveImpactResponseDto {
    return Object.assign(new GoalArchiveImpactResponseDto(), {
      weeks: weeksOf(read.weeks),
    });
  }
}

export class GoalCompletionImpactResponseDto {
  @ApiProperty({ type: () => [AffectedWeekResponseDto] })
  weeks!: AffectedWeekResponseDto[];

  @ApiProperty({ description: 'The plan of the current week holds the Goal.' })
  staysInCurrentWeek!: boolean;

  static from(read: {
    weeks: AffectedWeekRead[];
    staysInCurrentWeek: boolean;
  }): GoalCompletionImpactResponseDto {
    return Object.assign(new GoalCompletionImpactResponseDto(), {
      weeks: weeksOf(read.weeks),
      staysInCurrentWeek: read.staysInCurrentWeek,
    });
  }
}
