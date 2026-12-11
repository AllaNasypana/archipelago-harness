import type { ReactNode } from 'react';

/** The card of the Contributions section of Goal Details: its heading, then what the state shows. */
export function GoalContributionsFrame({
  title,
  action,
  notice,
  children,
}: {
  title: string;
  action?: ReactNode;
  notice?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby="contributions-title" className="card section-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="contributions-title" className="section-title">
          {title}
        </h2>
        {action}
      </div>
      {notice}
      {children}
    </section>
  );
}
