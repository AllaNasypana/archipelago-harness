// The page column; wraps the pages and not-found.tsx of this segment.
export default function GoalsLayout({ children }: LayoutProps<'/[locale]/goals'>) {
  return <div className="page-column">{children}</div>;
}
