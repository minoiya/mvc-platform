export function getAdminBasePath(): string {
  return document.body.dataset.adminBasePath ?? '';
}

export function adminUrl(path: string): string {
  const base = getAdminBasePath().replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}
