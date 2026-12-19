/**
 * Resolves a public asset path against Vite's base URL.
 * Needed so the app works both at the domain root and under a sub-path
 * such as https://<user>.github.io/<repo>/ (GitHub Pages).
 */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${path.replace(/^\/+/, '')}`;
}
