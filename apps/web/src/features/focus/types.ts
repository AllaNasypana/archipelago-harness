import type { useSensors } from '@dnd-kit/core';
import type {
  FocusEventHandler,
  KeyboardEventHandler,
  MouseEventHandler,
  PointerEventHandler,
  ReactNode,
  RefObject,
} from 'react';
import type { z } from 'zod';
import type { ExpectedAttentionItem } from '@/lib/api/get-expected-attention';
import type { PlanGoal, PlanVersion } from '@/lib/api/get-weekly-plan';
import type { PlanningState } from '@/lib/api/get-week-planning-state';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import type { PlanHistoryItem } from '@/lib/api/list-weekly-plan-versions';
import type { confirmPlanBodySchema } from './schemas/confirm-plan-body-schema';
import type { weeklyFocusQuerySchema } from './schemas/weekly-focus-query-schema';

export type WeeklyFocusTab = 'plan' | 'comparison' | 'history';
export type WeekBadgeKind = 'current' | 'future' | 'beyond' | 'past' | 'finalized';
export type WeekFocusMark = 'previous' | 'next' | 'range' | 'current' | 'tab';
/** The state of an inactive Goal of a plan row (AC-3). */
export type PlanGoalState = 'project-archived' | 'archived' | 'completed';

/** The api's today beside the planning state of the URL's week. */
export type WeekView = { today: string } & PlanningState;

/** One row of the Version History: the version and its server-rendered snapshot. */
export type VersionHistoryRow = { item: PlanHistoryItem; confirmed: string; snapshot: ReactNode };

/** What the Version History disclosure gives its component. */
export type UseVersionSnapshot = {
  openNumber: number | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  toggle: (number: number) => void;
};

/** One compared version of the Comparison tab: its number and its server-rendered body. */
export type ComparedVersion = { number: number; body: ReactNode };

/** The Current or Original choice of the Comparison tab. */
export type UseComparedVersion = { isOriginal: boolean; select: (isOriginal: boolean) => void };

/** The controlled state of a Tooltip that also opens and closes on a tap or a click. */
export type UseTapTooltip = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerProps: { onPointerDown: PointerEventHandler; onClick: MouseEventHandler };
};

export type WeeklyFocusQuery = z.infer<typeof weeklyFocusQuerySchema>;

export type WeekStepHrefs = {
  previous: string | null;
  next: string | null;
  current: string | null;
};

export type WeekGateProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** One row of the plan form: the Planned text stays raw until the request body is built. */
export type PlanRow = {
  goalId: string;
  name: string;
  projectName: string;
  plannedAttention: string;
  /** Set when the api refused this Goal on Confirm; the row shows its state (AC-4). */
  refusal: PlanGoalState | null;
  /** The state of a Goal of the opened version that is no longer active (US-06-07-web AC-4). */
  retained?: PlanGoalState | null;
};

/** What the live Total and the status line say, the first state that applies (AC-2). */
export type PlanStatus =
  | { kind: 'no_goals' }
  | { kind: 'over'; total: number }
  | { kind: 'refused'; count: number }
  | { kind: 'missing' }
  | { kind: 'needs_review'; unallocated: number }
  | { kind: 'full' };

/** A Goal the api refused on Confirm, with the state its row shows (AC-4). */
export type GoalRefusal = { goalId: string; state: PlanGoalState };

/** A week the api refused to take a plan for (AC-5). */
export type WeekRefusal = 'week_in_past' | 'week_beyond_planning_range' | 'week_finalized';

export type ConfirmPlanOutcome =
  | { kind: 'confirmed' }
  | { kind: 'plan_exists' }
  | { kind: 'session_ended' }
  | { kind: 'goals_refused'; goals: GoalRefusal[] }
  | { kind: 'week_refused'; reason: WeekRefusal }
  | { kind: 'failed' };

export type ConfirmPlanBody = z.infer<typeof confirmPlanBodySchema>;

/** The body of a save: the Confirm body with the opened `version` (US-06-07-web AC-2). */
export type SavePlanBody = ConfirmPlanBody;
/** What the draft of an edit differs in from the opened version (US-06-07-web AC-1, AC-3). */
export type PlanChange = 'unchanged' | 'order_only' | 'substantive';
export type PlanRefusal = Exclude<
  ConfirmPlanOutcome,
  { kind: 'confirmed' } | { kind: 'plan_exists' }
>;
export type SavePlanOutcome = { kind: 'saved' } | { kind: 'stale' } | PlanRefusal;
/** What the plan form takes from the edit block (US-06-07-web AC-1, AC-5). */
export type PlanEdit = {
  current: PlanVersion;
  isStale: boolean;
  isRereading: boolean;
  onSaved: () => void;
  onStale: () => void;
  onReload: () => void;
};
/** One Edit: the version it opened on. A new object per `open()`, so an old one is told apart. */
export type EditSession = { plan: PlanVersion };

/** The plan of the preceding week the Create form opens on, with its week range (US-06-09-web). */
export type CarriedPlan = {
  weekStart: string;
  weekEnd: string;
  version: number;
  goals: PlanGoal[];
};
export type CarryForward = { carried: CarriedPlan | null };
/** What a plannable week shows: Empty, the Create form or the carried draft (AC-1, AC-3). */
export type CreateBlock =
  | { kind: 'failed' }
  | { kind: 'empty' }
  | { kind: 'create' }
  | { kind: 'carried'; baseline: CarriedPlan; isPageOpened: boolean };

/** What the create block holds: what it shows and the latest successful carry read. */
export type RereadState = { block: CreateBlock; latest: CarryForward | null };
/** Whether the open form of the create block has changes or a Confirm in flight (AC-2, AC-5). */
export type Guard = { isDirty: boolean; isSaving: boolean };
/** A re-read that replaced content: `isOffer` when Empty stays Empty and the offer went (AC-2). */
export type Swap = { count: number; isOffer: boolean };

/** The onboarding step's create form: one opening Goal, its own Back, labels and texts. */
type WizardPlanProps = {
  openingGoal: EligibleGoal;
  /** In place of Cancel. */
  backAction: ReactNode;
  submitLabel: string;
  noGoalsLeftHint: string;
  /** The id that names the table. */
  titleId: string;
  /** The description of the warning toast when the week got a plan meanwhile. */
  planExistsText: string;
  onCancel?: undefined;
};

type PlainPlanProps = {
  onCancel: () => void;
  openingGoal?: undefined;
  backAction?: undefined;
  submitLabel?: undefined;
  noGoalsLeftHint?: undefined;
  titleId?: undefined;
  planExistsText?: undefined;
};

export type PlanFormProps = {
  week: string;
  eligibleGoals: EligibleGoal[];
  /** The api refused Goals: the page re-reads the eligible ones and the draft stays (AC-4). */
  onGoalsRefused: () => void;
  /** The user chose Discard Changes in the leave question: the form closes at once. */
  onDiscard: () => void;
} & (
  | ({ edit: PlanEdit } & PlainPlanProps)
  | ({
      edit?: undefined;
      onConfirmed: () => void;
      onPlanExists: () => void;
      /** The carried Goals the rows start with; the leave guard compares with them. */
      opening?: PlanGoal[];
      /** The page opened the form, not a click: the focus stays where it is. */
      isPageOpened?: boolean;
      /** The owner of the form learns when a Confirm starts and ends. */
      onSavingChange?: (isSaving: boolean) => void;
      /** The owner of the form learns when its rows differ from the opening (the leave guard). */
      onDirtyChange?: (isDirty: boolean) => void;
    } & (PlainPlanProps | WizardPlanProps))
);

/** What the browser read of Expected Attention gives: the failure is a value (AC-5). */
export type ExpectedAttentionOutcome =
  { kind: 'expected'; items: ExpectedAttentionItem[] } | { kind: 'failed' };

/** What one row shows in its Expected place (AC-1, AC-4, AC-5). */
export type ExpectedCell =
  { kind: 'loading' } | { kind: 'unavailable' } | { kind: 'value'; percent: number };

/** What the line under the plan table says about a pick-up (AC-2); `position` is 1-based. */
export type PlanReorderLine = {
  kind: 'moving' | 'dropped' | 'cancelled';
  goalId: string;
  position: number;
};

/** The pick-up model: the picked Goal, the order shown while it moves and the line (AC-2). */
export type PlanReorderState = {
  pickedId: string | null;
  shown: string[] | null;
  line: PlanReorderLine | null;
};

export type PlanReorderAction =
  | { type: 'activate'; goalId: string }
  | { type: 'move'; delta: -1 | 1 }
  | { type: 'drop' }
  | { type: 'drop_at'; goalId: string; index: number }
  | { type: 'cancel' }
  | { type: 'leave' };

/** The handlers a row's reorder handle takes from `usePlanReorder`. */
export type PlanReorderHandlers = {
  onClick: MouseEventHandler<HTMLButtonElement>;
  onKeyDown: KeyboardEventHandler<HTMLButtonElement>;
  onBlur: FocusEventHandler<HTMLButtonElement>;
};

export type UsePlanReorderOptions = {
  rows: PlanRow[];
  isSaving: boolean;
  onCommit: (ids: string[]) => void;
};

/** The ids a drag reports: the library's `active` and `over` are `{ id }` objects. */
export type PlanDragEnd = { active: { id: string | number }; over: { id: string | number } | null };

export type UsePlanReorder = {
  shownRows: PlanRow[];
  pickedId: string | null;
  line: PlanReorderLine | null;
  sensors: ReturnType<typeof useSensors>;
  handleDragStart: () => void;
  handleDragEnd: (event: PlanDragEnd) => void;
  handleFocusIn: (event: { target: EventTarget }) => void;
  handlePress: () => void;
  handleFor: (goalId: string) => PlanReorderHandlers;
  registerHandle: (goalId: string) => (node: HTMLButtonElement | null) => void;
};
