import { Info } from 'lucide-react';

type BannerProps = { title: string; description: string };

export function Banner({ title, description }: BannerProps) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-lg border border-info bg-info-soft p-4"
    >
      <Info aria-hidden="true" className="size-5 shrink-0 text-info" />
      <div className="min-w-0 flex-1">
        <h2 className="section-title">{title}</h2>
        <p className="mt-1 text-sm text-foreground">{description}</p>
      </div>
    </div>
  );
}
