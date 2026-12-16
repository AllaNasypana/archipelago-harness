import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Edit Plan; its action comes with US-06-07-web (C1). */
export function EditPlanButton({ label }: { label: string }) {
  return (
    <Button type="button" variant="outline" className="w-full xs:w-auto">
      <Pencil aria-hidden="true" className="size-4" />
      {label}
    </Button>
  );
}
