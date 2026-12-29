/** A data-URI SVG with a person's initials, for systems whose Avatar needs an image source. */
export function initialsSvg(name: string, bg: string, fg: string): string {
  const initials = String(name ?? '').split(/\s+/).map((w) => w[0] ?? '').join('').slice(0, 2).toUpperCase()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${bg}"/><text x="20" y="25" font-family="sans-serif" font-size="15" text-anchor="middle" fill="${fg}">${initials}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
export const initialsOf = (name: string) => String(name ?? '').split(/\s+/).map((w) => w[0] ?? '').join('').slice(0, 2).toUpperCase()
