import { createContext } from 'react';
import type { DeleteContributionValue } from '../types';

export const DeleteContributionContext = createContext<DeleteContributionValue | null>(null);
