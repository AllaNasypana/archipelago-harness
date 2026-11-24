import { AuthLayout } from '@/components/layout/auth-layout';

export default function PublicRouteLayout({ children }: LayoutProps<'/[locale]'>) {
  return <AuthLayout>{children}</AuthLayout>;
}
