import { createContext } from 'react';
import type { SavedContributionValue } from '../types';

export const SavedContributionContext = createContext<SavedContributionValue | null>(null);
