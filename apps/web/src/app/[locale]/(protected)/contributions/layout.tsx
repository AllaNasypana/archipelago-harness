// The page column; wraps the pages and not-found.tsx of this segment.
export default function ContributionsLayout({ children }: LayoutProps<'/[locale]/contributions'>) {
  return <div className="page-column">{children}</div>;
}
