import { z } from 'zod';
import { ADD_CONTRIBUTION_PARAM, ADD_CONTRIBUTION_PARAM_VALUE } from '../constants';

export const addContributionLinkSchema = z.object({
  [ADD_CONTRIBUTION_PARAM]: z.literal(ADD_CONTRIBUTION_PARAM_VALUE).optional().catch(undefined),
});
