import { createContext, type MouseEvent, type RefObject } from 'react';

export type FormDialogValue = {
  isOpen: boolean;
  close: () => void;
  openerRef: RefObject<HTMLElement | null>;
  handleOpenChange: (next: boolean) => void;
  rememberOpener: (event: MouseEvent<HTMLElement>) => void;
};

export const FormDialogContext = createContext<FormDialogValue | null>(null);
