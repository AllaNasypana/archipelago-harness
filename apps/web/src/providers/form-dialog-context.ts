import { createContext, type MouseEvent, type RefObject } from 'react';

export type FormDialogValue = {
  isOpen: boolean;
  close: () => void;
  openerRef: RefObject<HTMLElement | null>;
  handleOpenChange: (next: boolean) => void;
  rememberOpener: (event: MouseEvent<HTMLElement>) => void;
  /** The opener is gone with its row: the close restores focus to the page title instead. */
  forgetOpener: () => void;
};

export const FormDialogContext = createContext<FormDialogValue | null>(null);
