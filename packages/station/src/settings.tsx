import { FolderPicker, ModelSelect, Panel, RangeField, rangeText, type FolderView, type ModelOption } from '@stackassay/lab-kit'
import { FolderOpen, MessageCircleQuestion, Plus, RotateCcw, ShieldCheck, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { Recorded } from './actions'
import { Explain } from './explain'
import { Act, Inset, Part, Raw } from './shell'
import { ASK_MAY_LABEL, MAY_LABEL, signInOf, type ConfigField, type StationSettings } from './state'

/**
 * Settings: the Stack's config file as a form, drawn from the shape the Stack declares (`help --json`, config.fields).
 * Each setting is named in plain words with the file's key beside it, a number with a natural range is a slider with
 * what low, the default and high do, a model is chosen from the roles and the price list, and a folder is picked
 * from the repo (lab-kit's shared controls, the same ones Platform draws). A change is shown as a change to the file
 * before it is saved, held to the same bounds the command enforces. Then the whole list of what leaves this machine,
 * in the Stack's words.
 */

/** What has been typed into the form, a key at a time, as text. A key not in it stands as the file has it. */
export type Draft = Record<string, string>

/** What the richer controls draw from: the models a selector offers, and the repo's folders for a path. */
export interface FieldTools {
  /** Every model a setting may name: the repo's roles, then the listed models a bare id can call. */
  models?: ModelOption[]
  /** Reads one folder of the repo. Without it (a recording) a path is a plain text box. */
  folders?: (path: string) => Promise<FolderView>
  /** The repo's folder name, the picker's first crumb. */
  root?: string
}

/** How many of the file's unit one shown unit is: 1000 for milliseconds shown as seconds. */
const per = (f: ConfigField): number => (f.shown && f.shown.per > 0 ? f.shown.per : 1)
const isNumber = (f: ConfigField): boolean => f.type === 'number' || f.type === 'usd'

/** A map's value that is itself a list or a map, read back from the JSON the form shows it as; any other text stays text. */
function nested(text: string): unknown {
  if (!/^[[{]/.test(text)) return text
  try {
    const v: unknown = JSON.parse(text)
    return v !== null && typeof v === 'object' ? v : text
  } catch {
    return text
  }
}

/**
 * A setting as the form shows it: a number in its shown unit, a list one value a comma, a map one `name = value` a
 * line. A map's value that is itself a list or a map is shown as JSON, so it reads back as what the file held.
 */
export function asText(f: ConfigField, v: unknown): string {
  if (v === undefined || v === null) return ''
  if (isNumber(f) && typeof v === 'number') return String(+(v / per(f)).toFixed(6))
  if (f.type === 'models') return Array.isArray(v) ? v.join(', ') : String(v)
  if (f.type === 'map')
    return Object.entries(v as Record<string, unknown>)
      .map(([k, to]) => `${k} = ${to !== null && typeof to === 'object' ? JSON.stringify(to) : String(to)}`)
      .join('\n')
  return String(v)
}

/** The form's text as the file would hold it, or what is wrong with it. Pure. */
export function parse(f: ConfigField, text: string): { value: unknown } | { problem: string } {
  const t = text.trim()
  if (isNumber(f)) {
    // An emptied number that is not needed goes back to its default, as the file does when the key is left out.
    if (t === '' && !f.required && typeof f.default === 'number') return { value: f.default }
    const shown = Number(t)
    if (t === '' || !Number.isFinite(shown)) return { problem: 'A number is needed here.' }
    const n = +(shown * per(f)).toFixed(6)
    const said = (x: number) => rangeText(+(x / per(f)).toFixed(6))
    if (f.integer && !Number.isInteger(n)) return { problem: 'A whole number is needed here.' }
    if (f.min !== undefined && n < f.min) return { problem: `No less than ${said(f.min)}.` }
    if (f.max !== undefined && n > f.max) return { problem: `No more than ${said(f.max)}.` }
    if (f.moreThan !== undefined && n <= f.moreThan) return { problem: `More than ${said(f.moreThan)}.` }
    return { value: n }
  }
  if (f.type === 'models') {
    const list = t
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
    return f.required && !list.length ? { problem: 'At least one is needed.' } : { value: list }
  }
  if (f.type === 'map') {
    const out: Record<string, unknown> = {}
    for (const line of t.split('\n').filter((l) => l.trim())) {
      const at = line.indexOf('=')
      const [k, to] = [line.slice(0, at).trim(), line.slice(at + 1).trim()]
      if (at < 1 || !k || !to) return { problem: 'One a line, as name = value.' }
      out[k] = nested(to)
    }
    return { value: out }
  }
  return f.required && !t ? { problem: 'This one is needed.' } : { value: t }
}

/** One setting changed in the form: its value in the file and its value now, or what is wrong with what was typed. */
export interface Change {
  key: string
  before: unknown
  after?: unknown
  problem?: string
}

/** The keys whose text differs from the file, each with its value before and after, or its problem. Pure. */
export function changes(fields: ConfigField[], values: Record<string, unknown> | null, draft: Draft): Change[] {
  return fields.flatMap((f): Change[] => {
    const before = values?.[f.key] ?? f.default
    if (draft[f.key] === undefined || draft[f.key] === asText(f, before)) return []
    const p = parse(f, draft[f.key])
    if ('problem' in p) return [{ key: f.key, before, problem: p.problem }]
    return JSON.stringify(p.value) === JSON.stringify(before) ? [] : [{ key: f.key, before, after: p.value }]
  })
}

/**
 * The form with every number back at its default, as a draft: nothing is saved until the change is. The models, the
 * folders and a map of names are the person's own and have no default worth going back to, so they are left as they
 * are. Pure.
 */
export function defaultsDraft(fields: ConfigField[], draft: Draft): Draft {
  return { ...draft, ...Object.fromEntries(fields.filter((f) => isNumber(f) && typeof f.default === 'number').map((f) => [f.key, asText(f, f.default)])) }
}

/** The settings in the groups the Stack names, in the order each group first appears; ungrouped ones last. Pure. */
export function sections(fields: ConfigField[]): { title: string | null; fields: ConfigField[] }[] {
  const out: { title: string | null; fields: ConfigField[] }[] = []
  for (const f of fields) {
    const title = f.section ?? null
    if (title === null) continue
    const at = out.find((x) => x.title === title)
    if (at) at.fields.push(f)
    else out.push({ title, fields: [f] })
  }
  const rest = fields.filter((f) => !f.section)
  return rest.length ? [...out, { title: null, fields: rest }] : out
}

const line = (key: string, v: unknown) => `  "${key}": ${JSON.stringify(v)}`
const BOX = 'w-full max-w-md rounded border bg-bg px-2.5 py-1.5 text-[15px] text-ink focus:border-ink-3 focus:outline-none'

/** A list of models: one selector a row, each with Remove, and Add a model. The form still holds them as one text. */
function ModelList({ id, text, onChange, options, problem }: { id: string; text: string; onChange: (t: string) => void; options: ModelOption[]; problem?: string }) {
  const list = text.split(',').map((x) => x.trim())
  const rows = list.length === 1 && list[0] === '' ? [] : list
  const set = (next: string[]) => onChange(next.join(', '))
  return (
    <div className="space-y-2">
      {rows.map((m, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <ModelSelect id={i === 0 ? id : undefined} label={`Model ${i + 1}`} value={m} options={options} invalid={Boolean(problem)} onChange={(v) => set(rows.map((x, n) => (n === i ? v : x)))} />
          </div>
          <Act icon={Trash2} onClick={() => set(rows.filter((_, n) => n !== i))}>
            Remove
          </Act>
        </div>
      ))}
      <Act icon={Plus} onClick={() => set([...rows, ''])}>
        Add a model
      </Act>
    </div>
  )
}

function Field({ f, text, problem, onChange, tools }: { f: ConfigField; text: string; problem?: string; onChange: (t: string) => void; tools: FieldTools }) {
  const id = useId()
  const [picking, setPicking] = useState(false)
  const number = isNumber(f)
  const unit = f.type === 'usd' ? 'US dollars' : f.shown?.unit
  const def = typeof f.default === 'number' ? +(f.default / per(f)).toFixed(6) : null
  const described = problem ? `${id}-p` : undefined
  const more = (
    <>
      <p>{f.says}</p>
      {f.range && (
        <ul>
          <li>
            <b>Low.</b> {f.range.low}
          </li>
          <li>
            <b>Default.</b> {f.range.mid}
          </li>
          <li>
            <b>High.</b> {f.range.high}
          </li>
        </ul>
      )}
      <p>
        In the file it is <code>{f.key}</code>
        {f.shown && f.shown.per !== 1 ? `, held there in ${f.key.endsWith('Ms') ? 'milliseconds' : `units of 1/${f.shown.per}`}` : ''}. Read by {f.usedBy.join(', ')}.
      </p>
    </>
  )
  return (
    <Explain title={f.label ?? f.key} more={more} className="grid items-start gap-x-6 gap-y-2 border-t border-line py-3.5 first:border-t-0 first:pt-0 last:pb-0 @3xl:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]" data-setting={f.key}>
      <div>
        <label htmlFor={id} className="text-[15.5px] font-semibold text-ink">
          {f.label ?? f.key}
        </label>
        {f.required && <span className="ml-2 text-[13.5px] text-ink-3">needed</span>}
        {f.brief && <p className="mt-0.5 text-[14.5px] text-ink-2">{f.brief}</p>}
      </div>
      <div>
        {f.type === 'map' ? (
          <textarea id={id} rows={Math.max(2, text.split('\n').length)} value={text} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(problem)} aria-describedby={described} placeholder="name = value" className={`${BOX} font-mono text-[14.5px] ${problem ? 'border-warn' : 'border-line'}`} />
        ) : f.type === 'model' ? (
          <ModelSelect id={id} value={text} options={tools.models ?? []} invalid={Boolean(problem)} describedBy={described} onChange={onChange} />
        ) : f.type === 'models' ? (
          <ModelList id={id} text={text} options={tools.models ?? []} problem={problem} onChange={onChange} />
        ) : number && f.range && def !== null ? (
          <RangeField id={id} value={text} onChange={onChange} min={+(f.range.min / per(f)).toFixed(6)} max={+(f.range.max / per(f)).toFixed(6)} step={+((f.range.step ?? 1) / per(f)).toFixed(6)} def={def} unit={unit} guide={f.range} compact invalid={Boolean(problem)} describedBy={described} />
        ) : number ? (
          <span className="flex flex-wrap items-center gap-2">
            <input id={id} type="number" inputMode="decimal" step={f.type === 'usd' ? 0.5 : 'any'} value={text} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(problem)} aria-describedby={described} className={`${BOX} w-32 tabular-nums ${problem ? 'border-warn' : 'border-line'}`} />
            {unit && <span className="text-[14.5px] text-ink-2">{unit}</span>}
            {def !== null && <span className="text-[14px] text-ink-3">Default {rangeText(def)}.</span>}
          </span>
        ) : (
          <>
            <span className="flex flex-wrap items-start gap-2">
              <input id={id} type="text" spellCheck={false} value={text} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(problem)} aria-describedby={described} className={`${BOX} min-w-0 flex-1 font-mono text-[14.5px] ${problem ? 'border-warn' : 'border-line'}`} />
              {f.type === 'path' && tools.folders && (
                <Act icon={FolderOpen} onClick={() => setPicking((x) => !x)}>
                  Choose
                </Act>
              )}
            </span>
            {f.type === 'path' && picking && tools.folders && (
              <FolderPicker
                root={tools.root ?? 'this repo'}
                reads={f.reads}
                start={text}
                list={tools.folders}
                onClose={() => setPicking(false)}
                onChoose={(path) => {
                  onChange(path)
                  setPicking(false)
                }}
              />
            )}
          </>
        )}
        {problem && (
          <p id={`${id}-p`} className="mt-1 text-[14.5px] text-warn">
            {problem}
          </p>
        )}
      </div>
    </Explain>
  )
}

export function Settings({
  file,
  fields,
  values,
  draft,
  onDraft,
  outdates,
  leaves,
  save,
  problem,
  saved,
  station,
  tools = {},
}: {
  /** The config file, from the repo's root. */
  file: string
  fields: ConfigField[]
  values: Record<string, unknown> | null
  draft: Draft
  onDraft: (d: Draft) => void
  /** What a change to these keys puts out of date, in a sentence, or nothing. */
  outdates?: (keys: string[]) => string | null
  /** What leaves this machine: the whole list, a line each. */
  leaves: string[]
  /** The host's own way to write the file. Without one, the page is a recording and says so. */
  save?: (values: Record<string, unknown>) => void
  /** Why the last save was not kept, in the Stack's own words. */
  problem?: string | null
  /** The settings the last save wrote, until the form is edited again. */
  saved?: string[] | null
  /** Ask and the station: what Ask runs on and its monthly stop, shown between the Stack's settings and what leaves. */
  station?: ReactNode
  /** The models a selector offers and the repo's folders, from the host. */
  tools?: FieldTools
}) {
  const changed = changes(fields, values, draft)
  const good = changed.filter((c) => !c.problem)
  const bad = changed.some((c) => c.problem)
  const stale = good.length ? outdates?.(good.map((c) => c.key)) : null
  const groups = sections(fields)
  const resets = fields.some((f) => isNumber(f) && typeof f.default === 'number')
  return (
    <div className="space-y-8">
      <Part
        title="This Stack’s settings"
        icon={SlidersHorizontal}
        aside={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-mono text-[14px] text-ink-2">{file}</span>
            {resets && (
              <Act icon={RotateCcw} onClick={() => onDraft(defaultsDraft(fields, draft))}>
                Reset to defaults
              </Act>
            )}
          </span>
        }
      >
        <div id="settings-stack" className="scroll-mt-48 space-y-4">
          {resets && <p className="text-[14.5px] text-ink-2">Reset puts every number back at its default, as a change you save. Models, folders and names stay.</p>}
          {groups.map((g) => (
            <Panel key={g.title ?? 'rest'} className="px-5 py-4">
              {g.title && <h4 className="mb-3 text-[16px] font-semibold text-ink">{g.title}</h4>}
              {g.fields.map((f) => {
                const c = changed.find((x) => x.key === f.key)
                return <Field key={f.key} f={f} tools={tools} text={draft[f.key] ?? asText(f, values?.[f.key] ?? f.default)} problem={c?.problem} onChange={(t) => onDraft({ ...draft, [f.key]: t })} />
              })}
            </Panel>
          ))}
        </div>
      </Part>

      <Part title="The change to the file">
        <Panel className="space-y-3 px-5 py-4" aria-live="polite">
          {good.length === 0 ? (
            <p className="text-[15.5px] text-ink-2">{bad ? 'Nothing to save until the marked setting is put right.' : saved?.length ? `Saved ${saved.join(', ')} to ${file}. The terminal reads the same file.` : 'No changes. A change shows here before it is saved.'}</p>
          ) : (
            <>
              <Inset>
                <Raw>{[file, ...good.flatMap((c) => [`- ${line(c.key, c.before)}`, `+ ${line(c.key, c.after)}`])].join('\n')}</Raw>
              </Inset>
              {stale && <p className="text-[15.5px] text-ink">{stale}</p>}
              <div className="flex flex-wrap items-center gap-2">
                {save && (
                  <Act primary disabled={bad} onClick={() => save(Object.fromEntries(good.map((c) => [c.key, c.after])))}>
                    Save the change
                  </Act>
                )}
                <Act onClick={() => onDraft({})}>Discard</Act>
              </div>
              {!save && <Recorded>In the station on your own machine, Save writes exactly this change to the file, and the terminal reads the same file.</Recorded>}
              {problem && (
                <p className="text-[15.5px] text-warn" role="alert">
                  Not saved, and the file is as it was. {problem}
                </p>
              )}
            </>
          )}
        </Panel>
      </Part>

      {station}

      <Part title="What leaves this machine" icon={ShieldCheck}>
        <Panel className="px-5 py-4">
          <div id="settings-leaves" className="scroll-mt-48">
            <ul className="list-disc space-y-1.5 pl-5 text-[15.5px] leading-relaxed text-ink marker:text-ink-3">
              {leaves.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
        </Panel>
      </Part>
    </div>
  )
}

/** The settings screen's parts, as a short index at its top: each moves the page to that part. */
export const SETTINGS_PARTS = [
  { id: 'settings-stack', label: 'This Stack’s settings' },
  { id: 'spend', label: 'Models and spend' },
  { id: 'settings-ask', label: 'Ask and the station' },
  { id: 'settings-leaves', label: 'What leaves this machine' },
] as const

export function SettingsIndex({ parts = SETTINGS_PARTS }: { parts?: readonly { id: string; label: string }[] }) {
  return (
    <nav aria-label="On this screen" className="flex flex-wrap gap-1.5">
      {parts.map((p) => (
        <button key={p.id} type="button" onClick={() => document.getElementById(p.id)?.scrollIntoView({ block: 'start' })} className="rounded-full border border-line bg-surface px-3 py-1 text-[14.5px] text-ink-2 hover:border-ink-3 hover:text-ink">
          {p.label}
        </button>
      ))}
    </nav>
  )
}

/**
 * Ask and the station: the model a typed question is answered by, Ask's monthly stop, and where the two switches in
 * the header stand. The station's own file (`.stackassay/station.json`), shared by every Stack's station in the repo.
 * It names a model and never a key. Without a host the page is a recording, and says what these are on a real one.
 */
export function AskSettings({ settings, file, save, models = [] }: { settings?: StationSettings; file: string; /** Resolves when saved; rejects with what is wrong. */ save?: (ask: { model: string }) => Promise<void>; /** The models and sign-ins Ask may answer on, for its selector. */ models?: ModelOption[] }) {
  const model = useId()
  const [draft, setDraft] = useState<{ model?: string }>({})
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)
  const was = { model: settings?.ask.model ?? '' }
  const now = { model: (draft.model ?? was.model).trim() }
  const changed = now.model !== was.model
  const on = signInOf(now.model)
  // Under a parent that names Ask's model (Platform's Models page), the choice is the parent's in every station.
  const held = Boolean(settings?.parent?.askModel)
  const row = 'grid items-start gap-x-6 gap-y-1 border-t border-line py-3.5 first:border-t-0 first:pt-0 @3xl:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]'
  return (
    <Part title="Ask and the station" icon={MessageCircleQuestion} aside={<span className="font-mono text-[14px] text-ink-2">{file}</span>}>
      <Panel className="px-5 py-4">
        <Explain
          id="settings-ask"
          className={`scroll-mt-48 ${row}`}
          title="The model Ask answers on"
          more={
            <>
              <p>A role in .stackassay/models.json or a model id, called on your own key. Or claude-code or codex, which answers on that sign-in on this machine and uses no key.</p>
              <p>It is never assumed. Until one is named, Ask answers its prepared questions, which call no model.</p>
              {on && (
                <p>
                  Your {on.name} sign-in{on.model ? `, on ${on.model}` : ''}. The records and the question go to {on.vendor} through {on.bin} on this machine, started with no access to this repo. What {on.vendor} counts for it is on that plan or account.
                </p>
              )}
            </>
          }
        >
          <div>
            <label htmlFor={model} className="text-[15px] font-semibold text-ink">
              The model Ask answers on
            </label>
          </div>
          <div>
            <ModelSelect id={model} disabled={!save || held} value={draft.model ?? was.model} options={models} placeholder="a role, a model id, claude-code or codex" onChange={(v) => (setDraft({ ...draft, model: v }), setSaid(null))} />
            {held && (
              <p className="mt-1 text-[14.5px] leading-snug text-ink" data-parent-ask>
                {settings!.parent!.name} chooses this model for every station it hosts.{' '}
                {settings!.parent!.settingsHref && (
                  <a href={settings!.parent!.settingsHref.replace(/#.*$/, '')} className="text-accent underline underline-offset-2 hover:text-ink">
                    Change it in {settings!.parent!.name}
                  </a>
                )}
              </p>
            )}
          </div>
        </Explain>
        <Explain
          className={row}
          title="What Ask may spend"
          more={
            <>
              <p>Each question states its estimate first, and what it cost is kept in the spend ledger.</p>
              <p>Ask has no cap of its own. A question is paid for at the provider its model is called on, and counts toward the month’s one cap, set under Models and spend. A sign-in’s use is on that plan and is not counted.</p>
            </>
          }
        >
          <p className="text-[15px] font-semibold text-ink">What Ask may spend</p>
          <p className="text-[15.5px] text-ink">{on ? `Your ${on.name} sign-in. No cap applies.` : now.model ? 'The month’s cap, with every other paid command.' : 'No model is named.'}</p>
        </Explain>
        <Explain className={row} title="The two switches" more={<p>What the station may do and how far Ask goes are set in the station’s header and kept in the same file. Ask never does more than the station.</p>}>
          <p className="text-[15px] font-semibold text-ink">The two switches</p>
          <p className="text-[15.5px] text-ink">{settings ? `The station: ${MAY_LABEL[settings.mayNow].toLowerCase()}. Ask: ${ASK_MAY_LABEL[settings.askMayNow].toLowerCase()}.` : 'The station: show only, propose, or run with my yes. Ask: answer, fill in, or run.'}</p>
        </Explain>
        <div className="space-y-2 border-t border-line pt-3.5" aria-live="polite">
          {save ? (
            <div className="flex flex-wrap items-center gap-2">
              <Act
                primary
                disabled={!changed || settings?.locked}
                onClick={() =>
                  save({ model: now.model }).then(
                    () => (setDraft({}), setSaid({ ok: true, text: `Saved to ${file}.` })),
                    (e: Error) => setSaid({ ok: false, text: `Not saved. ${e.message}` }),
                  )
                }
              >
                Save
              </Act>
              {changed && <Act onClick={() => (setDraft({}), setSaid(null))}>Discard</Act>}
              {settings?.locked && <span className="text-[14.5px] text-ink-2">This station was started to show only, so nothing is saved from it.</span>}
            </div>
          ) : (
            <Recorded>In the station on your own machine, these are saved to {file}, and a typed question is answered by the model you name here.</Recorded>
          )}
          {said && (
            <p className={`text-[15.5px] ${said.ok ? 'text-ink' : 'text-warn'}`} role={said.ok ? undefined : 'alert'}>
              {said.text}
            </p>
          )}
        </div>
      </Panel>
    </Part>
  )
}
