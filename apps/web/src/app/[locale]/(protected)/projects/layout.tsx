// The page column; wraps the pages and not-found.tsx of this segment.
export default function ProjectsLayout({ children }: LayoutProps<'/[locale]/projects'>) {
  return <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">{children}</div>;
}
