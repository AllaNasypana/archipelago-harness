import { describeGoalTransition } from '../../../../test/support/goal-transition-unit.js';
import { ArchiveGoal } from './archive-goal.js';

describe('ArchiveGoal (US-03-07-api)', () => {
  describeGoalTransition('archive', ArchiveGoal);
});
