import { useFormDialogValue } from './use-form-dialog-value';

/** The state and the close handle for what sits inside a `FormDialog`. */
export function useFormDialog(): { isOpen: boolean; close: () => void } {
  const { isOpen, close } = useFormDialogValue();
  return { isOpen, close };
}
