import { Pencil } from 'lucide-react';
import type { Ref } from 'react';
import { Button } from '@/components/ui/button';

type EditPlanButtonProps = { label: string; onClick: () => void; ref?: Ref<HTMLButtonElement> };

/** Edit Plan: it opens the plan form on the Current version (US-06-07-web AC-1). */
export function EditPlanButton({ label, onClick, ref }: EditPlanButtonProps) {
  return (
    <Button
      ref={ref}
      type="button"
      variant="outline"
      className="w-full xs:w-auto"
      onClick={onClick}
    >
      <Pencil aria-hidden="true" className="size-4" />
      {label}
    </Button>
  );
}
