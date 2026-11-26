// The page column; wraps both page.tsx and not-found.tsx of this segment.
export default function ProjectLayout({ children }: LayoutProps<'/[locale]/projects/[id]'>) {
  return <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">{children}</div>;
}
