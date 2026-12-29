import type { ReactElement, ReactNode } from 'react';

export const COMPARISON_TITLE_ID = 'dashboard-comparison-title';

type ComparisonSectionProps = {
  title: string;
  /** Names the group of the version pills. */
  pillsLabel: string;
  pills?: ReactNode;
  children: ReactNode;
};

/** The Attention Comparison section: its heading with the version pills, then its content. */
export function ComparisonSection({
  title,
  pillsLabel,
  pills,
  children,
}: ComparisonSectionProps): ReactElement {
  return (
    <section className="card section-card" aria-labelledby={COMPARISON_TITLE_ID}>
      <div className="section-heading-row">
        <h2 id={COMPARISON_TITLE_ID} className="section-title">
          {title}
        </h2>
        {pills ? (
          <div role="group" aria-label={pillsLabel} className="flex flex-wrap gap-2">
            {pills}
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}
