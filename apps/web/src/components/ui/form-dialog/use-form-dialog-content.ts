import { focusFirstField } from '@/lib/utils/focus-first-field';
import { restoreFocus } from '@/lib/utils/restore-focus';
import { useFormDialogValue } from '@/hooks/use-form-dialog-value';

type UseFormDialogContentOptions = {
  isBusy: boolean;
  onDismiss?: () => void;
  initialFocus?: string;
};

/** The close, focus and dismissal handlers of the modal panel. */
export function useFormDialogContent({
  isBusy,
  onDismiss,
  initialFocus,
}: UseFormDialogContentOptions) {
  const { close, openerRef } = useFormDialogValue();

  function dismiss() {
    if (isBusy) return;
    if (onDismiss) onDismiss();
    else close();
  }

  function handleEscapeKeyDown(event: Event) {
    event.preventDefault();
    dismiss();
  }

  function handlePointerDownOutside(event: Event) {
    event.preventDefault();
    dismiss();
  }

  function handleOpenAutoFocus(event: Event) {
    event.preventDefault();
    const content = event.currentTarget as HTMLElement;
    const target = initialFocus ? content.querySelector<HTMLElement>(initialFocus) : null;
    if (target) target.focus();
    else focusFirstField(content);
  }

  function handleCloseAutoFocus(event: Event) {
    event.preventDefault();
    restoreFocus(openerRef.current);
  }

  return {
    dismiss,
    handleEscapeKeyDown,
    handlePointerDownOutside,
    handleOpenAutoFocus,
    handleCloseAutoFocus,
  };
}
