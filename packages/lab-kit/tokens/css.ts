/**
 * Turn the lab kit's DTCG token file into CSS custom properties. Colours become `--<name>` (the names theme.css and
 * every app already use); font families become `--lk-font-<name>`, which theme.css maps into Tailwind's `--font-*`.
 * Pure and dependency-free so a test can check the committed tokens.css is current.
 */
export interface DtcgColor { colorSpace: 'srgb'; components: number[]; hex: string }
type Token = { $value: unknown; $description?: string }
type Group = { $type?: string; $description?: string } & Record<string, unknown>

const isToken = (v: unknown): v is Token => typeof v === 'object' && v !== null && '$value' in v

const family = (f: string) => (/^[\w-]+$/.test(f) ? f : `"${f}"`)

export function tokensToCss(file: Record<string, unknown>): string {
  const lines: string[] = []
  for (const [groupName, g] of Object.entries(file)) {
    if (groupName.startsWith('$')) continue
    const group = g as Group
    for (const [name, t] of Object.entries(group)) {
      if (name.startsWith('$') || !isToken(t)) continue
      const note = t.$description ? ` /* ${t.$description.replace(/\*\//g, '')} */` : ''
      if (group.$type === 'color') lines.push(`  --${name}: ${(t.$value as DtcgColor).hex};${note}`)
      else if (group.$type === 'fontFamily') lines.push(`  --lk-font-${name}: ${(t.$value as string[]).map(family).join(', ')};${note}`)
      else throw new Error(`${groupName}.${name}: unsupported $type ${group.$type}`)
    }
  }
  return `/* Generated from tokens/lab-kit.tokens.json by \`pnpm --filter @stackassay/lab-kit build:tokens\`. Do not edit. */\n:root {\n${lines.join('\n')}\n  color-scheme: light;\n}\n`
}
