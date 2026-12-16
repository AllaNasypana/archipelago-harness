import { useI18n } from '@/features/i18n';

/** Expected Attention with no number: `visible` for sight, "not available" for a screen reader. */
export function ExpectedUnavailable({ visible }: { visible: string }) {
  const { messages } = useI18n();

  return (
    <>
      <span aria-hidden="true">{visible}</span>
      <span className="sr-only">{messages.focus.plan.form.expectedUnavailable}</span>
    </>
  );
}
