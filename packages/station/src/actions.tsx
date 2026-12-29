import { Panel } from '@stackassay/lab-kit'
import { Copy, type LucideIcon } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { RunView, type Runs } from './host'
import { Act, Inset, Part, Raw } from './shell'
import { SLOTS, STATUS_OF, type FlagSpec, type Help, type VerbSpec } from './state'

/**
 * Every command as an action, drawn from the Stack's own `help --json`: what it does, its flags as controls filled
 * from the config, the estimate before it spends, and the exact command for the terminal, CI or an agent. Nothing
 * here can offer a verb or a flag the command does not have. A Stack adds only what the document cannot say: a
 * verb's name as people say it, its icon, its estimate and what is on file.
 */

/** A verb's flags as filled in: text for a value, true or false for a switch. */
export type Values = Record<string, string | boolean>

/** A flag's value as text: a list joined by commas, anything else as written. */
const asText = (v: unknown): string => (Array.isArray(v) ? v.join(',') : v === undefined || v === null || typeof v === 'object' ? '' : String(v))

/** What a verb runs with when no flag is given: each flag's config value, else its own default. Pure. */
export function defaults(verb: VerbSpec, config: Record<string, unknown> | null): Values {
  const out: Values = {}
  for (const f of verb.flags) out[f.name] = f.type === 'boolean' ? f.default === true : f.config && config && config[f.config] !== undefined ? asText(config[f.config]) : asText(f.default)
  return out
}

const quoted = (v: string) => (/^[\w./:,@=+-]+$/.test(v) ? v : `'${v.replace(/'/g, `'\\''`)}'`)

/** The command as typed: the verb, then each flag that differs from what the verb would run with anyway. Pure. */
export function commandLine(bin: string, verb: VerbSpec, values: Values, base: Values, also: string[] = []): string {
  const flags = verb.flags.flatMap((f) => {
    const v = values[f.name] ?? base[f.name]
    if (f.type === 'boolean') return v === true ? [`--${f.name}`] : []
    const same = v === base[f.name] && !f.required
    return same || v === '' ? (f.required ? [`--${f.name} ${f.value ?? `<${f.name}>`}`] : []) : [`--${f.name} ${quoted(String(v))}`]
  })
  return [bin, verb.name, ...flags, ...also].join(' ')
}

/** The flags to hand the command: each one that differs from what the verb would run with anyway. Pure. */
export function changed(verb: VerbSpec, values: Values, base: Values): Values {
  const out: Values = {}
  for (const f of verb.flags) {
    const v = values[f.name] ?? base[f.name]
    if (f.type === 'boolean') {
      if (v === true) out[f.name] = true
    } else if (v !== '' && v !== undefined && (v !== base[f.name] || f.required)) out[f.name] = String(v)
  }
  return out
}

/**
 * A command line read back into a verb and its flags (`<bin> <verb> --dry-run`). Only a verb and flags the command
 * has; a placeholder (`<calls.jsonl>`) is left for the reader to fill in. Null when the line is not this command's. Pure.
 */
export function parseLine(help: Help, line: string): { verb: string; values: Values } | null {
  const [bin, name, ...rest] = line.trim().split(/\s+/)
  const verb = help.verbs.find((v) => v.name === name)
  if (bin !== help.bin || !verb) return null
  const values: Values = {}
  for (let i = 0; i < rest.length; i++) {
    const f = verb.flags.find((x) => `--${x.name}` === rest[i])
    if (!f) continue
    if (f.type === 'boolean') values[f.name] = true
    else if (rest[i + 1] !== undefined && !rest[i + 1].startsWith('--')) {
      const v = rest[++i]
      if (!v.startsWith('<')) values[f.name] = v
    }
  }
  return { verb: verb.name, values }
}

export interface Estimate {
  calls: number
  usd: number
  /** Where the figure comes from, and what it leaves out. */
  note?: string
}

/** What a Stack adds to one verb of its command. */
export interface VerbExtra<S, K extends string = string> {
  /** The verb as people say it: "Prove the checks". */
  label: string
  icon: LucideIcon
  /** For a verb that spends: the calls and the cost with these flags. */
  estimate?: (s: S, values: Values) => Estimate | null
  /** What this verb has left on file, in a sentence, or nothing. */
  onFile?: (s: S) => string | null
  /** The stage its result is read on, when that is not the verb's own. */
  opens?: K
}

/** The four groups the actions sit in, as `status` names them. */
const GROUPS: { status: string; label: string }[] = [
  { status: 'adopt', label: 'Adopt' },
  { status: 'prove', label: 'Prove' },
  { status: 'fix', label: 'Fix' },
  { status: 'watch', label: 'Run and watch' },
]
const groupOf = (v: VerbSpec) => (v.stage ? STATUS_OF[v.stage] : 'watch')

const usd = (x: number) => (x > 0 && x < 0.01 ? 'under $0.01' : `$${x.toFixed(2)}`)
const isMain = (f: FlagSpec) => Boolean(f.config || f.required || f.default !== undefined)

function Field({ flag, value, onChange }: { flag: FlagSpec; value: string | boolean; onChange: (v: string | boolean) => void }) {
  const id = useId()
  const name = <span className="font-mono text-[13.5px] whitespace-nowrap text-ink-3">--{flag.name}</span>
  if (flag.type === 'boolean')
    return (
      <div className="flex items-start gap-2.5">
        <input id={id} type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="mt-1.5 size-4 accent-accent" />
        <label htmlFor={id} className="text-[15.5px] leading-snug text-ink">
          {flag.says} {name}
        </label>
      </div>
    )
  const number = flag.type === 'number' || flag.type === 'usd'
  return (
    <div>
      <label htmlFor={id} className="block text-[15.5px] leading-snug text-ink">
        {flag.says} {name}
      </label>
      <input
        id={id}
        type={number ? 'number' : 'text'}
        inputMode={number ? 'decimal' : undefined}
        min={number ? 0 : undefined}
        step={flag.type === 'usd' ? 0.5 : undefined}
        value={String(value)}
        placeholder={flag.value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full max-w-md rounded border border-line bg-bg px-2.5 py-1.5 font-mono text-[14.5px] text-ink focus:border-ink-3 focus:outline-none"
      />
    </div>
  )
}

export function Commands<S, K extends string>({
  help,
  config,
  extras,
  s,
  verb,
  onVerb,
  values,
  onValues,
  filledBy,
  stageOf,
  onGo,
  run,
  next,
}: {
  help: Help
  /** The config's values, which a flag falls back to. */
  config: Record<string, unknown> | null
  extras: Record<string, VerbExtra<S, K>>
  s: S
  /** The verb open, by name. */
  verb: string
  onVerb: (name: string) => void
  /** What has been filled in so far, a verb at a time. */
  values: Record<string, Values>
  onValues: (verb: string, v: Values) => void
  /** Set when something other than the reader filled the flags in, with what it did. */
  filledBy?: string | null
  /** The station stage a slot is shown on: its id and name. */
  stageOf: (v: VerbSpec) => { id: K; label: string } | null
  onGo: (k: K) => void
  /** The host's runs. Without a host, the page is a recording and says so. */
  run?: Runs
  /** The verb `status` names as the next step. It is marked, and it is the one open until another is chosen. */
  next?: string
}) {
  const [copied, setCopied] = useState(false)
  const shown = help.verbs.filter((v) => extras[v.name])
  const open = shown.find((v) => v.name === verb) ?? shown.find((v) => v.name === next) ?? shown[0]
  const x = extras[open.name]
  const base = defaults(open, config)
  const v = { ...base, ...values[open.name] }
  const set = (name: string, to: string | boolean) => {
    setCopied(false)
    onValues(open.name, { ...values[open.name], [name]: to })
  }
  const flags = open.flags.filter((f) => !f.hidden && f.name !== 'dry-run')
  const main = flags.filter(isMain)
  const more = flags.filter((f) => !isMain(f))
  const line = commandLine(help.bin, open, v, base)
  const est = open.spends ? x.estimate?.(s, v) : null
  const stop = open.flags.find((f) => f.type === 'usd' && f.config)
  const lands = stageOf(open)
  const onFile = x.onFile?.(s)
  const copy = () => {
    void navigator.clipboard?.writeText(line)
    setCopied(true)
  }
  const going = run?.of(open.name)
  const busy = Boolean(going && !going.endedAt)
  const cannot = run?.problem(open.name)

  return (
    <div className="space-y-8">
      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 @4xl:grid-cols-4">
        {GROUPS.map((g) => (
          <section key={g.status}>
            <h3 className="text-[15px] font-semibold text-ink-2">{g.label}</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {shown
                .filter((c) => groupOf(c) === g.status)
                .sort((a, b) => SLOTS.indexOf(a.stage ?? 'running') - SLOTS.indexOf(b.stage ?? 'running'))
                .map((c) => {
                  const Icon = extras[c.name].icon
                  const on = c.name === open.name
                  return (
                    <li key={c.name}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => onVerb(c.name)}
                        className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-left text-[15px] leading-snug transition ${on ? 'border-accent bg-highlight text-ink ring-1 ring-accent' : 'border-line bg-surface text-ink hover:bg-surface-2'}`}
                      >
                        <Icon aria-hidden="true" size={15} strokeWidth={1.75} className={`shrink-0 ${on ? 'text-accent' : 'text-ink-3'}`} />
                        {extras[c.name].label}
                        {c.name === next && <span className="text-[13.5px] font-medium text-accent">next</span>}
                      </button>
                    </li>
                  )
                })}
            </ul>
          </section>
        ))}
      </div>

      <Part title={x.label} icon={x.icon} aside={<span className="font-mono text-[14px] text-ink-2">{`${help.bin} ${open.name}`}</span>}>
        <Panel className="grid gap-x-8 gap-y-6 px-5 py-4 @3xl:grid-cols-2">
          <div className="min-w-0 space-y-4">
            <p className="text-[16.5px] leading-relaxed text-ink">{open.says}</p>
            {filledBy && (
              <p className="text-[15.5px] text-ink-2">
                <strong className="font-semibold text-ink">Filled in by Ask.</strong> {filledBy}
              </p>
            )}
            {main.length > 0 && (
              <div className="space-y-3.5">
                {main.map((f) => (
                  <Field key={f.name} flag={f} value={v[f.name]} onChange={(to) => set(f.name, to)} />
                ))}
              </div>
            )}
            {(more.length > 0 || help.shared.length > 0) && (
              <details>
                <summary className="cursor-pointer text-[15.5px] text-accent">Every other flag this command takes, {more.length + help.shared.filter((f) => !f.hidden).length}</summary>
                <div className="mt-3 space-y-3">
                  {more.map((f) => (
                    <Field key={f.name} flag={f} value={v[f.name]} onChange={(to) => set(f.name, to)} />
                  ))}
                  <ul className="space-y-1 text-[14.5px] text-ink-2">
                    {help.shared
                      .filter((f) => !f.hidden)
                      .map((f) => (
                        <li key={f.name}>
                          <span className="font-mono text-[13.5px] text-ink">--{f.name}</span> {f.says}
                        </li>
                      ))}
                  </ul>
                </div>
              </details>
            )}
            {onFile && (
              <p className="text-[15.5px] text-ink-2">
                <strong className="font-semibold text-ink">On file.</strong> {onFile}
              </p>
            )}
          </div>
          <div className="min-w-0 space-y-3">
            <p className="text-[16.5px] text-ink" aria-live="polite">
              {open.spends ? (
                est ? (
                  <>
                    <strong className="font-semibold">
                      {est.calls} calls, about {usd(est.usd)}.
                    </strong>{' '}
                    {est.note}
                    {stop && v[stop.name] !== '' ? ` No call is started past $${Number(v[stop.name]).toFixed(2)}.` : ''}
                  </>
                ) : (
                  'This command spends. It states its estimate before any call, and stops at the spend stop.'
                )
              ) : (
                <>
                  <strong className="font-semibold">Free.</strong> {open.longRunning ? 'It makes no paid call of its own, and runs until you stop it.' : 'No paid call is made.'}
                </>
              )}
            </p>
            <Inset>
              <Raw>
                {`$ ${line}`}
                {open.spends ? `\n$ ${commandLine(help.bin, open, v, base, ['--dry-run'])}` : ''}
              </Raw>
            </Inset>
            {open.spends && <p className="text-[14.5px] text-ink-2">The second line states the calls and the estimate, and spends nothing.</p>}
            <div className="flex flex-wrap items-center gap-2">
              {run && (
                <Act primary disabled={busy} onClick={() => run.start(open.name, changed(open, v, base))}>
                  {open.spends && stop && v[stop.name] !== '' ? `Run, up to $${Number(v[stop.name]).toFixed(2)}` : open.longRunning ? 'Start' : 'Run'}
                </Act>
              )}
              {run && open.spends && (
                <Act disabled={busy} onClick={() => run.start(open.name, { ...changed(open, v, base), 'dry-run': true })}>
                  Estimate, spend nothing
                </Act>
              )}
              <Act icon={Copy} onClick={copy}>
                {copied ? 'Copied' : 'Copy the command'}
              </Act>
              {lands && <Act onClick={() => onGo(lands.id)}>Go to {lands.label.toLowerCase()}</Act>}
            </div>
            {!run && <Recorded>In the station on your own machine, Run starts this command here and shows it as it goes. The terminal, CI and your coding agent run the same line.</Recorded>}
            {cannot && (
              <p className="text-[15.5px] text-warn" role="alert">
                {cannot}
              </p>
            )}
            {run && going && <RunView run={going} exit={help.exit} onStop={() => run.stop(open.name)} />}
          </div>
        </Panel>
      </Part>
    </div>
  )
}

/** What a recording cannot do, said once where the doing would be. */
export function Recorded({ children }: { children: ReactNode }) {
  return <p className="text-[14.5px] leading-snug text-ink-2">This page is a recording, so nothing runs or is written here. {children}</p>
}
