// The page column; wraps the page and not-found.tsx of this segment.
export default function UnknownPageLayout({ children }: LayoutProps<'/[locale]/[...rest]'>) {
  return <div className="page-column">{children}</div>;
}
