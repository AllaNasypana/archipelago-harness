import type { LucideIcon } from 'lucide-react';

export type WelcomeFeatureProps = { icon: LucideIcon; title: string; description: string };

export function WelcomeFeature({ icon: Icon, title, description }: WelcomeFeatureProps) {
  return (
    <li className="flex items-start gap-4 text-left">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </li>
  );
}
