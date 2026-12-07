import { describeGoalStatus } from '../../../../test/support/goal-status-unit.js';
import { ReopenGoal } from './reopen-goal.js';

describe('ReopenGoal (US-03-08-api)', () => {
  describeGoalStatus('reopen', ReopenGoal);
});
