import { createContext } from 'react';
import type { EditContributionValue } from '../types';

export const EditContributionContext = createContext<EditContributionValue | null>(null);
