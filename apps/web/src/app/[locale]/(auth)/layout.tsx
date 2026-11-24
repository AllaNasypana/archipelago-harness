import { AuthLayout } from '@/components/layout/auth-layout';

export default function AuthRouteLayout({ children }: LayoutProps<'/[locale]'>) {
  return <AuthLayout>{children}</AuthLayout>;
}
