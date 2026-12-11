import { usePathname } from 'next/navigation';
import { localeFromPathname, type Locale } from '@/features/i18n';

export function useUrlLocale(): Locale {
  return localeFromPathname(usePathname());
}
