import { cookies } from 'next/headers';
import { SIDEBAR_COOKIE } from '../constants';
import { parseSidebarCollapsed } from './sidebar-cookie';

export async function readSidebarCollapsed(): Promise<boolean> {
  return parseSidebarCollapsed((await cookies()).get(SIDEBAR_COOKIE)?.value);
}
