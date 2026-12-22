/** The control's size while the week is read: arrow, range button, arrow. */
export function WeekControlFallback() {
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      <span className="skeleton size-9 shrink-0" />
      <span className="skeleton h-9 w-44 max-w-full" />
      <span className="skeleton size-9 shrink-0" />
    </div>
  );
}
