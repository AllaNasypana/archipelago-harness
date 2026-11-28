// The page column; wraps the pages and not-found.tsx of this segment.
export default function ProjectsLayout({ children }: LayoutProps<'/[locale]/projects'>) {
  return <div className="page-column">{children}</div>;
}
