/**
 * Experiment 5 briefs: four fictional brands, each with a short DESIGN.md in the shape Google open-sourced (YAML
 * front matter for tokens, then prose rules). Brand names and palettes are invented for this lab.
 */
import type { Brand } from './slop'

export interface BrandBrief extends Brand { id: string; title: string; brief: string; designMd: string }

const md = (b: Omit<BrandBrief, 'designMd'>, rules: string[], extra: Record<string, string>) => `---
name: ${b.name}
colors:
${b.colors.map((c, i) => `  ${['primary', 'secondary', 'accent', 'surface', 'ink'][i] ?? `c${i}`}: "${c}"`).join('\n')}
typography:
  display: "${b.display}"
  body: "${b.body}"
${Object.entries(extra).map(([k, v]) => `${k}: ${v}`).join('\n')}
---

# ${b.name} design rules

${rules.map((r) => `- ${r}`).join('\n')}
`

const base: Omit<BrandBrief, 'designMd'>[] = [
  { id: 'roaster', title: 'Coffee roaster', name: 'Fernhill Roasters', brief: 'A landing page for Fernhill Roasters, a small-batch coffee roaster selling a monthly bean subscription. Hero, three subscription tiers, a short origin story, and a sign-up call to action.', colors: ['#7a2e1f', '#d9a441', '#2f5d50', '#f6efe4', '#24170f'], display: 'Fraunces', body: 'Source Serif 4' },
  { id: 'devtool', title: 'Developer tool', name: 'Quarry', brief: 'A landing page for Quarry, a command-line tool that finds slow database queries in production. Hero with a terminal snippet, three features, a pricing teaser, and a “Get started” call to action.', colors: ['#0b6e4f', '#f2c14e', '#e4572e', '#f4f1ea', '#121212'], display: 'Space Grotesk', body: 'IBM Plex Sans' },
  { id: 'finance', title: 'Personal finance app', name: 'Tally', brief: 'A landing page for Tally, a budgeting app for freelancers with irregular income. Hero, how it works in three steps, two testimonials, and an app download call to action.', colors: ['#1d3557', '#e76f51', '#2a9d8f', '#fbf8f3', '#14213d'], display: 'DM Serif Display', body: 'Work Sans' },
  { id: 'nonprofit', title: 'Climate nonprofit', name: 'Saltmarsh Trust', brief: 'A landing page for Saltmarsh Trust, a nonprofit restoring coastal wetlands. Hero, impact numbers, three current projects, and a donation call to action.', colors: ['#3d5a40', '#c9a227', '#5b8e9e', '#f3f0e6', '#1f2a1f'], display: 'Playfair Display', body: 'Karla' },
]

const RULES: Record<string, { rules: string[]; extra: Record<string, string> }> = {
  roaster: { rules: ['Warm, tactile and unhurried: generous whitespace, serif type throughout.', 'Primary is roasted brick; use the gold only for prices and highlights.', 'No gradients. Flat color fields and thin rules, like a printed label.'], extra: { radius: '2px', tone: 'warm, crafted' } },
  devtool: { rules: ['Engineered and direct: monospace for code, tight grids, hard edges.', 'Green is the brand; the yellow and red are for status only.', 'Dark terminal blocks on a light paper background; no glows or gradients.'], extra: { radius: '4px', tone: 'precise, technical' } },
  finance: { rules: ['Calm and trustworthy: deep navy for structure, coral for calls to action only.', 'Big serif headlines, plain sans body, numbers set in tabular figures.', 'Illustration-free: use numbers and short sentences instead of decoration.'], extra: { radius: '12px', tone: 'calm, reassuring' } },
  nonprofit: { rules: ['Grounded and hopeful: marsh green and estuary blue, gold for impact numbers.', 'Editorial layout with large serif headings, like a field journal.', 'No stock-photo gradients or neon; muted natural tones only.'], extra: { radius: '0px', tone: 'grounded, hopeful' } },
}

export const BRAND_BRIEFS: BrandBrief[] = base.map((b) => ({ ...b, designMd: md(b, RULES[b.id].rules, RULES[b.id].extra) }))

/**
 * Our own short anti-generic guidance, written for this lab after reading Anthropic's frontend-design post (not its
 * skill text). The same guidance for every brief, with no brand information.
 */
/**
 * Experiment 6 arm: the catalogued AI design tells as a banned list, added after the brand DESIGN.md. Wording follows
 * the tell catalogue in @stackassay/lab-kit/tells (sources: Krebs 2026, Impeccable, Anthropic frontend-design).
 */
export const BANNED_TELLS = `Do not use any of these patterns, which read as AI-generated:
- a coloured stripe on one edge (top or left) of a card, as a border or an inset shadow
- violet, purple or indigo colours or gradients; gradient text; glassmorphism, glows or coloured shadows
- an italic or differently coloured accent word inside the main headline
- a small tracked all-caps label above headings; a pill badge above the main headline
- a row of three or more big numbers with small labels under them
- identical cards with one large corner radius everywhere; cards inside cards
- emoji used as icons; an arrow glyph at the end of button or link text; "A, B, C" middle-dot meta lines
- a cream or beige page background paired with a serif display face, unless the brand file asks for it`

export const ANTI_GENERIC = `Design guidance:
- Avoid the generic AI look: no Inter, Roboto, Arial, Open Sans or system font stacks, no purple or violet gradients on white, no evenly spaced cards with soft shadows by default.
- Choose a distinctive display typeface and a complementary body typeface that suit this subject, and name them in font-family.
- Commit to a small, cohesive palette: one dominant color, one sharp accent, and neutrals; derive it from the subject, not from a template.
- Make one bold layout decision (asymmetry, a strong grid, oversized type or a full-bleed color field) and carry it through.`
