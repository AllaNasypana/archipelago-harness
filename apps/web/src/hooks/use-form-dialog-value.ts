import { use } from 'react';
import { FormDialogContext, type FormDialogValue } from '@/providers/form-dialog-context';

export function useFormDialogValue(): FormDialogValue {
  const value = use(FormDialogContext);
  if (!value) throw new Error('FormDialog parts need a FormDialog above them');
  return value;
}
