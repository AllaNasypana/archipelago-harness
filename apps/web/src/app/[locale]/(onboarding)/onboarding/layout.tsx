import type { ReactNode } from 'react';
import { WizardFrame } from '@/features/onboarding';

export default function WizardLayout({ children }: { children: ReactNode }) {
  return <WizardFrame>{children}</WizardFrame>;
}
