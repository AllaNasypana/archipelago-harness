import { createContext } from 'react';
import type { RestoreContributionValue } from '../types';

export const RestoreContributionContext = createContext<RestoreContributionValue | null>(null);
