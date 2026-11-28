'use client';

import { PageErrorPage } from '@/components/layout/page-error-page';

type ErrorProps = { error: unknown; retry: () => void };

export default function ProtectedError({ retry }: ErrorProps) {
  return (
    <div className="page-column">
      <PageErrorPage retry={retry} />
    </div>
  );
}
