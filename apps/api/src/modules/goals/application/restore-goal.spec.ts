import { describeGoalTransition } from '../../../../test/support/goal-transition-unit.js';
import { RestoreGoal } from './restore-goal.js';

describe('RestoreGoal (US-03-07-api)', () => {
  describeGoalTransition('restore', RestoreGoal);
});
