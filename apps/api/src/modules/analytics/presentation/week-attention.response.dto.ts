import { ApiProperty } from '@nestjs/swagger';
import type {
  AttentionGoalRead,
  AttentionPlannedGoalRead,
  AttentionShareGoalRead,
  VersionAttentionRead,
  WeekAttentionRead,
} from '../application/week-attention.js';

export class AttentionProjectResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  archived!: boolean;
}

/** A Goal with its minutes of the week and its live name and state. */
export class AttentionGoalResponseDto {
  @ApiProperty({ format: 'uuid' })
  goalId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  completed!: boolean;

  @ApiProperty()
  archived!: boolean;

  @ApiProperty({ type: () => AttentionProjectResponseDto })
  project!: AttentionProjectResponseDto;

  @ApiProperty({ type: 'integer', minimum: 0, example: 90 })
  minutes!: number;
}

const SHARE =
  'Unrounded `100 · minutes / trackedMinutes`; null without tracked minutes.';

export class AttentionShareGoalResponseDto extends AttentionGoalResponseDto {
  @ApiProperty({ type: Number, nullable: true, description: SHARE })
  actual!: number | null;
}

export class AttentionPlannedGoalResponseDto extends AttentionShareGoalResponseDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 100, example: 40 })
  plannedAttention!: number;
}

/** Focus and Unplanned of the week against one confirmed version (BR-024). */
export class VersionAttentionResponseDto {
  @ApiProperty({ type: 'integer', minimum: 1, example: 1 })
  version!: number;

  @ApiProperty({ type: 'integer', minimum: 0 })
  focusMinutes!: number;

  @ApiProperty({ type: 'integer', minimum: 0 })
  unplannedMinutes!: number;

  @ApiProperty({ type: Number, nullable: true, description: SHARE })
  focus!: number | null;

  @ApiProperty({ type: Number, nullable: true, description: SHARE })
  unplanned!: number | null;

  @ApiProperty({ type: () => [AttentionPlannedGoalResponseDto] })
  goals!: AttentionPlannedGoalResponseDto[];

  @ApiProperty({ type: () => [AttentionShareGoalResponseDto] })
  unplannedGoals!: AttentionShareGoalResponseDto[];
}

/** Tracked minutes of a week, each Goal's minutes, and Focus / Unplanned per version (FR-033). */
export class WeekAttentionResponseDto {
  @ApiProperty({
    type: String,
    example: '2026-03-16',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  })
  weekStart!: string;

  @ApiProperty({ type: String, example: 'Europe/Kyiv' })
  timeZone!: string;

  @ApiProperty({ type: 'integer', minimum: 0, example: 150 })
  trackedMinutes!: number;

  @ApiProperty({ type: () => [AttentionGoalResponseDto] })
  goals!: AttentionGoalResponseDto[];

  @ApiProperty({
    type: () => VersionAttentionResponseDto,
    nullable: true,
    description: 'Version 1; null for No Confirmed Plan.',
  })
  original!: VersionAttentionResponseDto | null;

  @ApiProperty({
    type: () => VersionAttentionResponseDto,
    nullable: true,
    description: 'The Current version; null for No Confirmed Plan.',
  })
  current!: VersionAttentionResponseDto | null;

  static from(read: WeekAttentionRead): WeekAttentionResponseDto {
    return Object.assign(new WeekAttentionResponseDto(), {
      weekStart: read.weekStart,
      timeZone: read.timeZone,
      trackedMinutes: read.trackedMinutes,
      goals: read.goals.map(goalOf),
      original: read.original && versionOf(read.original),
      current: read.current && versionOf(read.current),
    });
  }
}

const projectOf = (
  project: AttentionGoalRead['project'],
): AttentionProjectResponseDto => ({
  id: project.id,
  name: project.name,
  archived: project.archived,
});

/** A Goal's live fields, without its minutes. */
export const liveGoalOf = (goal: Omit<AttentionGoalRead, 'minutes'>) =>
  ({
    goalId: goal.goalId,
    name: goal.name,
    completed: goal.completed,
    archived: goal.archived,
    project: projectOf(goal.project),
  }) satisfies Omit<AttentionGoalResponseDto, 'minutes'>;

export const goalOf = (goal: AttentionGoalRead) =>
  ({
    ...liveGoalOf(goal),
    minutes: goal.minutes,
  }) satisfies AttentionGoalResponseDto;

const shareGoalOf = (goal: AttentionShareGoalRead) =>
  ({
    ...goalOf(goal),
    actual: goal.actual,
  }) satisfies AttentionShareGoalResponseDto;

export const plannedGoalOf = (goal: AttentionPlannedGoalRead) =>
  ({
    ...shareGoalOf(goal),
    plannedAttention: goal.plannedAttention,
  }) satisfies AttentionPlannedGoalResponseDto;

export const versionOf = (version: VersionAttentionRead) =>
  ({
    version: version.version,
    focusMinutes: version.focusMinutes,
    unplannedMinutes: version.unplannedMinutes,
    focus: version.focus,
    unplanned: version.unplanned,
    goals: version.goals.map(plannedGoalOf),
    unplannedGoals: version.unplannedGoals.map(shareGoalOf),
  }) satisfies VersionAttentionResponseDto;
