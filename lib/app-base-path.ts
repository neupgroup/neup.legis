// Returns the configured application base path with one leading slash and no trailing slash.
export function getAppBasePath() {
  const basePath = process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
  return basePath === '/' ? '' : `/${basePath.replace(/^\/+|\/+$/g, '')}`;
}
