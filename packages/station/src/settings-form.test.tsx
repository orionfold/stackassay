import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { folderName, StationFrame, versionOf } from './frame'
import { modelOptions, ModelsSettings, providerOptions } from './models'
import { AskSettings, asText, changes, defaultsDraft, parse, sections, Settings, SETTINGS_PARTS } from './settings'
import { ASK_MAY, ASK_MAY_LABEL, ASK_MAY_SAYS, MAY, MAY_LABEL, MAY_SAYS, type ConfigField, type ModelsState } from './state'
import { ASK_STOPS, MAY_STOPS, Switches } from './switches'

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

const FIELDS: ConfigField[] = [
  { key: 'current', type: 'model', label: 'The model you run today', section: 'Models', default: '', required: true, says: 'Today’s model.', usedBy: ['baseline'] },
  { key: 'others', type: 'models', label: 'Where you might move', section: 'Models', default: [], says: 'Others.', usedBy: ['assay'] },
  { key: 'trials', type: 'number', label: 'Trials for each case', section: 'Runs and spend', default: 4, integer: true, min: 1, max: 20, range: { min: 1, max: 20, low: 'No verdict under three.', mid: 'Four tells them apart.', high: 'Steadier, and dearer.' }, says: 'Trials.', usedBy: ['assay'] },
  { key: 'maxUsd', type: 'usd', label: 'Spend stop for one command', section: 'Runs and spend', default: 2, moreThan: 0, says: 'The stop.', usedBy: ['assay'] },
  { key: 'timeoutMs', type: 'number', label: 'Time for one call', section: 'Runs and spend', default: 120000, min: 5000, shown: { unit: 'seconds', per: 1000 }, range: { min: 5000, max: 600000, step: 5000, low: 'Fails slow answers.', mid: 'Covers a long case.', high: 'Waits out a slow provider.' }, says: 'Time.', usedBy: ['assay'] },
  { key: 'cases', type: 'path', label: 'Where your cases live', section: 'Files', default: 'conf/cases', says: 'The folder.', usedBy: ['validate'] },
  { key: 'extra', type: 'map', default: {}, says: 'A map.', usedBy: ['serve'] },
]

describe('the settings form', () => {
  it('names each setting in plain words, groups them, and keeps what it means, its range and its key for the guide', () => {
    const html = renderToStaticMarkup(<Settings file="conf/config.json" fields={FIELDS} values={{ current: 'old', others: ['a', 'b'] }} draft={{}} onDraft={() => {}} leaves={['Nothing.']} save={() => {}} />)
    const on = text(html)
    for (const x of ['The model you run today', 'Where you might move', 'Trials for each case', 'Spend stop for one command', 'Time for one call', 'Where your cases live', 'Models', 'Runs and spend', 'Files', 'About this', 'In the file it is trials', 'held there in milliseconds', 'Reset to defaults']) expect(on, x).toContain(x)
    // The key is no longer the label.
    expect(html).not.toMatch(/<label[^>]*>\s*timeoutMs/)
    expect(sections(FIELDS).map((g) => [g.title, g.fields.map((f) => f.key)])).toEqual([['Models', ['current', 'others']], ['Runs and spend', ['trials', 'maxUsd', 'timeoutMs']], ['Files', ['cases']], [null, ['extra']]])
    // A row is its label and its control: what it means is said by the Guide, or under About this on a page with none.
    expect(html).toMatch(/<details[^>]*>\s*<summary[^>]*>About this<\/summary>/)
    // A ranged number is a slider with the default marked; what low, the default and high do is in its guide.
    expect(html).toMatch(/type="range"[^>]*min="1"[^>]*max="20"/)
    for (const x of ['default 4', 'Low. No verdict under three.', 'Default. Four tells them apart.', 'High. Steadier, and dearer.']) expect(on).toContain(x)
    // Milliseconds are shown as seconds, and a number with no natural top stays a box with its default said.
    expect(html).toMatch(/type="range"[^>]*min="5"[^>]*max="600"[^>]*step="5"/)
    expect(on).toContain('default 120')
    expect(on).toContain('US dollars Default 2.')
    // A list of models is a selector a row with Remove, and Add a model.
    expect((html.match(/role="combobox"/g) ?? []).length).toBe(3)
    expect(on).toContain('Add a model')
    // No setting is marked wrong before anything is typed.
    expect(html).not.toContain('aria-invalid="true"')
    expect(on).not.toContain('A number is needed here.')
    expect(on).toContain('No changes.')
  })

  it('shows a setting’s short line under its label when the Stack gives one, and nothing when it does not', () => {
    const fields: ConfigField[] = [{ ...FIELDS[0], brief: 'A role in your models file, or a model id.' }, FIELDS[1]]
    const html = renderToStaticMarkup(<Settings file="conf/config.json" fields={fields} values={{ current: 'old', others: ['a', 'b'] }} draft={{}} onDraft={() => {}} leaves={['Nothing.']} />)
    expect(html.split('A role in your models file, or a model id.')).toHaveLength(2)
    const second = html.slice(html.indexOf(`data-setting="${FIELDS[1].key}"`))
    expect(second.slice(0, second.indexOf('</label>') + 200)).not.toMatch(/<p class="mt-0\.5/)
  })

  it('holds a shown unit to the file’s own bounds, and an emptied number goes back to its default', () => {
    const t = FIELDS[4]
    expect(asText(t, 120000)).toBe('120')
    expect(parse(t, '90')).toEqual({ value: 90000 })
    expect(parse(t, '2')).toEqual({ problem: 'No less than 5.' })
    expect(parse(FIELDS[3], '')).toEqual({ value: 2 })
    expect(parse(FIELDS[3], '0')).toEqual({ problem: 'More than 0.' })
    expect(parse(FIELDS[3], 'x')).toEqual({ problem: 'A number is needed here.' })
    expect(changes(FIELDS, { timeoutMs: 120000 }, { timeoutMs: '90', maxUsd: '' })).toEqual([{ key: 'timeoutMs', before: 120000, after: 90000 }])
  })

  it('resets every number to its default as a change to look over, and leaves the models and folders alone', () => {
    const values = { current: 'old', trials: 9, maxUsd: 7, timeoutMs: 30000, cases: 'elsewhere' }
    const draft = defaultsDraft(FIELDS, { current: 'typed' })
    expect(draft).toEqual({ current: 'typed', trials: '4', maxUsd: '2', timeoutMs: '120' })
    expect(changes(FIELDS, values, draft).map((c) => [c.key, c.after])).toEqual([['current', 'typed'], ['trials', 4], ['maxUsd', 2], ['timeoutMs', 120000]])
  })

  it('offers a folder picker for a path only where a host can list the repo', () => {
    const page = (folders?: () => Promise<{ path: string; parent: null; folders: string[]; files: string[] }>) => text(renderToStaticMarkup(<Settings file="f" fields={FIELDS} values={{}} draft={{}} onDraft={() => {}} leaves={[]} tools={{ folders, root: 'app' }} />))
    expect(page(async () => ({ path: '', parent: null, folders: [], files: [] }))).toContain('Choose')
    expect(page()).not.toContain('Choose')
  })

  it('lists its parts for the index at the top of the screen', () => {
    expect(SETTINGS_PARTS.map((p) => p.label)).toEqual(['This Stack’s settings', 'Models and spend', 'Ask and the station', 'What leaves this machine'])
  })
})

describe('the models a selector offers', () => {
  const models: ModelsState = {
    file: '.stackassay/models.json',
    exists: true,
    month: '2026-12',
    problem: null,
    cap: { monthlyUsd: 20, isDefault: true, spentUsd: 0, state: 'ok' },
    providers: [
      { name: 'openrouter', label: 'OpenRouter', kind: 'openai-chat', baseUrl: 'https://openrouter.ai/api/v1', host: 'openrouter.ai', keyEnv: 'OPENROUTER_API_KEY', auth: 'key', builtIn: true, keySet: true, needsAllow: false, spentUsd: 0 },
      { name: 'openai', label: 'OpenAI API', kind: 'openai-chat', baseUrl: 'https://api.openai.com/v1', host: 'api.openai.com', keyEnv: 'OPENAI_API_KEY', auth: 'key', builtIn: true, keySet: false, needsAllow: false, spentUsd: 0 },
    ],
    roles: [{ name: 'old', provider: 'openai', model: 'gpt-5-mini', params: null, inPerM: null, outPerM: null, list: { inPerM: 0.25, outPerM: 2, asOf: '2026-12-01', from: 'vendor' } }],
    used: [
      { as: 'current', name: 'old', role: true, provider: 'openai', model: 'gpt-5-mini', problem: null },
      { as: 'candidates', name: 'vendor/unlisted', role: false, provider: 'openrouter', model: 'vendor/unlisted', problem: null },
    ],
  }
  const prices = { asOf: '2026-12-01', rows: [{ provider: 'openrouter', label: 'OpenRouter', model: 'openai/gpt-6-luna', inPerM: 0.1, outPerM: 0.5 }, { provider: 'openai', label: 'OpenAI API', model: 'gpt-6-luna', inPerM: 0.1, outPerM: 0.5 }] }
  it('lists the repo’s roles, then what is already named, then the models a bare id can call', () => {
    expect(modelOptions(models, prices).map((o) => [o.group, o.value])).toEqual([['Roles in this repo', 'old'], ['Named in this repo', 'vendor/unlisted'], ['OpenRouter', 'openai/gpt-6-luna']])
    expect(modelOptions(models, prices)[0]).toMatchObject({ detail: 'gpt-5-mini at OpenAI API', inPerM: 0.25, outPerM: 2 })
    // Ask may also answer on a sign-in, which is never counted.
    expect(modelOptions(models, prices, { signIns: true }).filter((o) => o.group === 'Sign-ins on this machine').map((o) => [o.value, o.detail])).toEqual([['claude-code', 'your Claude Code sign-in, no key, not counted'], ['codex', 'your Codex sign-in, no key, not counted']])
    // With no price list yet, the roles and what is named still stand.
    expect(modelOptions(models, null).map((o) => o.value)).toEqual(['old', 'vendor/unlisted'])
    // A role's model is chosen from its own provider's listed models.
    expect(providerOptions(prices, 'openai').map((o) => o.value)).toEqual(['gpt-6-luna'])
  })
})

describe('a station Platform hosts', () => {
  const models: ModelsState = {
    file: '.stackassay/models.json',
    exists: false,
    month: '2026-12',
    problem: null,
    cap: { parent: { name: 'Platform', settingsHref: '/models/#spend' }, monthlyUsd: 20, isDefault: false, spentUsd: 12.4, state: 'ok' },
    providers: [{ name: 'openrouter', label: 'OpenRouter', kind: 'openai-chat', baseUrl: 'https://openrouter.ai/api/v1', host: 'openrouter.ai', keyEnv: 'OPENROUTER_API_KEY', auth: 'key', builtIn: true, keySet: true, needsAllow: false, spentUsd: 0.4 }],
    roles: [],
    used: [],
  }
  it('shows the cap as Platform’s, for the whole instance, changed there and not here', () => {
    const html = renderToStaticMarkup(<ModelsSettings models={models} save={async () => {}} />)
    const on = text(html)
    expect(on).toContain('Platform holds this cap for every station it hosts, and the figure counts everything Platform has spent this month, here and elsewhere.')
    expect(on).toContain('$12.40 of $20.00 this month')
    expect(html).toContain('href="/models/#spend"')
    expect(html).toMatch(/<input[^>]*disabled=""[^>]*aria-label="Cap for the month, in US dollars"/)
    expect(on).toContain('this project’s own share for December')
  })
  it('shows the model Ask answers on as Platform’s choice', () => {
    const settings = { may: 'run' as const, ask: { model: 'claude-code:haiku', may: 'fill' as const }, locked: false, mayNow: 'run' as const, askMayNow: 'fill' as const, canAsk: true, problem: null, parent: { name: 'Platform', settingsHref: '/models/#spend', askModel: true } }
    const html = renderToStaticMarkup(<AskSettings settings={settings} file=".stackassay/station.json" save={async () => {}} />)
    expect(text(html)).toContain('Platform chooses this model for every station it hosts. Change it in Platform')
    expect(html).toContain('href="/models/"')
    expect(html).toMatch(/role="combobox"[^>]*disabled=""/)
    // A parent that leaves Ask's model to the station holds nothing.
    expect(renderToStaticMarkup(<AskSettings settings={{ ...settings, parent: { name: 'Platform', askModel: false } }} file="f" save={async () => {}} />)).not.toContain('data-parent-ask')
  })
})

describe('the frame every station wears', () => {
  const frame = (over: Partial<Parameters<typeof StationFrame>[0]> = {}) =>
    renderToStaticMarkup(
      <StationFrame name="Sample" stack="sample@1.2.3" repo="/Users/someone/work/app" repoShown="~/work/app" readAt="2026-12-01T12:00:00Z" onRead={() => {}} site="https://stackassay.com/stacks/sample/" {...over}>
        <p>the page</p>
      </StationFrame>,
    )
  it('carries the brand, the station’s name, the folder by its name, and Read again on the title’s row', () => {
    const html = frame()
    const on = text(html)
    for (const x of ['Stack Assay', 'Station', 'Sample 1.2.3', 'Sample station', 'Working in app', 'Files read at', 'Read again', 'the page', 'Docs (stackassay.com)', 'Release notes (stackassay.com)', 'Copyright']) expect(on, x).toContain(x)
    // The whole path is not on the page until it is asked for, and then with the home folder as ~.
    expect(on).not.toContain('/Users/someone')
    expect(html).toContain('title="~/work/app"')
    // A link to the public site opens a new tab.
    expect(html).toMatch(/href="https:\/\/stackassay\.com\/stacks\/sample\/#docs" target="_blank" rel="noopener"/)
    expect(versionOf('sample@1.2.3')).toBe('1.2.3')
    expect(folderName('/a/b/app/')).toBe('app')
    expect(folderName('C:\\work\\app')).toBe('app')
  })
  it('names each switch by where it stands, in one row', () => {
    const on = text(renderToStaticMarkup(<Switches settings={{ may: 'run', ask: { model: '', may: 'fill' }, locked: false, mayNow: 'run', askMayNow: 'fill', canAsk: true, problem: null }} onChange={() => {}} />))
    expect(on).toContain('This station may Run with my yes Ask may Fill in')
    // Every stop is in the menu with its line, from the same words the host enforces.
    expect(MAY_STOPS.map((x) => `${x.label}. ${x.says}`)).toEqual(MAY.map((x) => `${MAY_LABEL[x]}. ${MAY_SAYS[x]}`))
    expect(ASK_STOPS.map((x) => `${x.label}. ${x.says}`)).toEqual(ASK_MAY.map((x) => `${ASK_MAY_LABEL[x]}. ${ASK_MAY_SAYS[x]}`))
  })
})
