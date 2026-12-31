// The site is served from the domain root in local development, but from a
// sub-path (e.g. /Design-web/) on GitHub Pages. Vite exposes that prefix as
// BASE_URL; route paths inside the app stay root-relative ('/work', ...),
// and only URLs written to the address bar or into hrefs carry the prefix.
const basePath = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** Prefix a root-relative app path with the deployment base path. */
export function appPath(path: string): string {
  return basePath + path;
}

/** Strip the deployment base path from a browser pathname. */
export function stripBase(pathname: string): string {
  if (!basePath) return pathname;
  if (pathname === basePath) return '/';
  return pathname.startsWith(`${basePath}/`) ? pathname.slice(basePath.length) : pathname;
}
