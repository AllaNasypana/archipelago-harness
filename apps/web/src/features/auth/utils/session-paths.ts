import { AUTH_PATHS, PUBLIC_PATHS } from '../constants';

const includes = (paths: readonly string[], path: string) => paths.includes(path);

export const isPublicPath = (path: string): boolean => includes(PUBLIC_PATHS, path);

export const isAuthPath = (path: string): boolean => includes(AUTH_PATHS, path);
