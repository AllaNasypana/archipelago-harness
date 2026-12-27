import type { ReactElement } from 'react';

/** A dash in place of a value; `label` says why to assistive technology. */
export function NoValue({ label }: { label: string }): ReactElement {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">{label}</span>
    </>
  );
}
