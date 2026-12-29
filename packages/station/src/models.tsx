import { ModelSelect, Panel, SpendCapForm, SpendShares, type ModelOption } from '@stackassay/lab-kit'
import { KeyRound, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Recorded } from './actions'
import { Explain } from './explain'
import { Act, Inset, Part, Raw } from './shell'
import { monthName, SPEND_HASH, spendView } from './spend'
import type { HostPrices } from './host'
import { SIGN_INS, signInOf, type ModelsPatch, type ModelsState, type UsedPrice } from './state'

/**
 * Models and spend: the repo's shared settings file as a form, and every model this Stack would call with the host its
 * key goes to. A key is never shown, stored or sent to this page: the page sees the name of the variable that holds
 * it and whether that variable is set. A change is shown as a change to the file before it is saved, and the host
 * checks it as the file is always checked. The same in every Stack's station, since the file is shared.
 *
 * The month has one cap across every provider: the most the Stacks in this repo may spend on model keys, 20 US
 * dollars until it is changed here, drawn with the same parts as Platform's Models page (lab-kit `SpendCapForm`,
 * `SpendShares`). What the month has taken is counted from the repo's spend ledger.
 */

interface RoleRow {
  name: string
  provider: string
  model: string
  inPerM: string
  outPerM: string
  added?: boolean
  removed?: boolean
}
interface ProviderRow {
  name: string
  baseUrl: string
  keyEnv: string
  added?: boolean
  removed?: boolean
}

const text = (n: number | null) => (n === null ? '' : String(n))
const rolesOf = (m: ModelsState): RoleRow[] => m.roles.map((r) => ({ name: r.name, provider: r.provider, model: r.model, inPerM: text(r.inPerM), outPerM: text(r.outPerM) }))
const ownOf = (m: ModelsState): ProviderRow[] => m.providers.filter((p) => !p.builtIn && p.auth === 'key').map((p) => ({ name: p.name, baseUrl: p.baseUrl, keyEnv: p.keyEnv }))
const price = (t: string): number | '' => (t.trim() === '' ? '' : Number(t))

/**
 * The models a setting may name, for the selector: the repo's roles first (a role stands for a model on any
 * provider), then every listed model a bare id can call, which is the default provider's (OpenRouter's). A model on
 * another vendor's own API is named through a role. `signIns` adds the two sign-ins, for Ask. Pure.
 */
export function modelOptions(m: ModelsState | undefined, prices: HostPrices | null, o: { signIns?: boolean } = {}): ModelOption[] {
  const label = (name: string) => m?.providers.find((p) => p.name === name)?.label ?? name
  const roles: ModelOption[] = (m?.roles ?? []).map((r) => {
    const price = r.inPerM !== null && r.outPerM !== null ? { inPerM: r.inPerM, outPerM: r.outPerM } : r.list ? { inPerM: r.list.inPerM, outPerM: r.list.outPerM } : {}
    return { value: r.name, name: r.name, group: 'Roles in this repo', detail: `${r.model} at ${label(r.provider)}`, ...price }
  })
  const signIns: ModelOption[] = o.signIns ? Object.entries(SIGN_INS).map(([id, s]) => ({ value: id, name: id, group: 'Sign-ins on this machine', detail: `your ${s.name} sign-in, no key, not counted` })) : []
  const listed: ModelOption[] = (prices?.rows ?? []).filter((r) => r.provider === DEFAULT_PROVIDER).map((r) => ({ value: r.model, name: r.model, group: r.label, inPerM: r.inPerM, outPerM: r.outPerM }))
  // A model already named that no list holds stays offered, so the selector shows what the file says.
  const known = new Set([...roles, ...signIns, ...listed].map((x) => x.value))
  const named: ModelOption[] = [...new Set((m?.used ?? []).filter((u) => !u.signIn && !u.role && u.name && !known.has(u.name)).map((u) => u.name))].map((name) => ({ value: name, name, group: 'Named in this repo' }))
  return [...roles, ...signIns, ...named, ...listed]
}

/** The provider a bare model id is called on, as the kit has it. */
export const DEFAULT_PROVIDER = 'openrouter'

/** The listed models of one provider, for a role's model id. Pure. */
export const providerOptions = (prices: HostPrices | null, provider: string): ModelOption[] => (prices?.rows ?? []).filter((r) => r.provider === provider).map((r) => ({ value: r.model, name: r.model, group: r.label, inPerM: r.inPerM, outPerM: r.outPerM }))

/** The change the form holds, as the host takes it: only what differs from the file. Pure. */
export function modelsPatch(m: ModelsState, roles: RoleRow[], own: ProviderRow[]): ModelsPatch {
  const patch: ModelsPatch = {}
  const was = new Map(rolesOf(m).map((r) => [r.name, r]))
  for (const r of roles) {
    const name = r.name.trim()
    if (!name) continue
    const before = was.get(name)
    if (r.removed) {
      if (before) (patch.roles ??= {})[name] = null
      continue
    }
    if (!before) {
      ;(patch.roles ??= {})[name] = { provider: r.provider, model: r.model.trim(), ...(r.inPerM.trim() ? { inPerM: price(r.inPerM) } : {}), ...(r.outPerM.trim() ? { outPerM: price(r.outPerM) } : {}) }
      continue
    }
    const change = { ...(r.provider !== before.provider ? { provider: r.provider } : {}), ...(r.model.trim() !== before.model ? { model: r.model.trim() } : {}), ...(r.inPerM.trim() !== before.inPerM ? { inPerM: price(r.inPerM) } : {}), ...(r.outPerM.trim() !== before.outPerM ? { outPerM: price(r.outPerM) } : {}) }
    if (Object.keys(change).length) (patch.roles ??= {})[name] = change
  }
  const had = new Map(ownOf(m).map((p) => [p.name, p]))
  for (const p of own) {
    const name = p.name.trim()
    if (!name) continue
    const before = had.get(name)
    if (p.removed) {
      if (before) (patch.providers ??= {})[name] = null
      continue
    }
    const change = { ...(p.baseUrl.trim() !== (before?.baseUrl ?? '') ? { baseUrl: p.baseUrl.trim() } : {}), ...(p.keyEnv.trim() !== (before?.keyEnv ?? '') ? { keyEnv: p.keyEnv.trim() } : {}) }
    if (Object.keys(change).length) (patch.providers ??= {})[name] = change
  }
  return patch
}

/** The change as lines for a reader: what is set and what is taken out. Pure. */
export function patchLines(file: string, patch: ModelsPatch): string {
  const lines = [file]
  if (patch.monthlyUsd !== undefined) lines.push(patch.monthlyUsd === null ? '- monthlyUsd' : `+ monthlyUsd: ${patch.monthlyUsd}`)
  for (const part of ['providers', 'roles'] as const)
    for (const [name, v] of Object.entries(patch[part] ?? {})) lines.push(v === null ? `- ${part}.${name}` : `+ ${part}.${name}: ${JSON.stringify(v)}`)
  return lines.join('\n')
}

/** A price for a reader: dollars in and out a million tokens. Pure. */
const rate = (n: number): string => `$${Number.isInteger(Math.round(n * 1e6) / 1e4) ? n.toFixed(2) : String(+n.toFixed(4))}`
export const perMillion = (p: { inPerM: number; outPerM: number }): string => `${rate(p.inPerM)} in, ${rate(p.outPerM)} out`

/** Where a model's price is from, in a few words. With none, an estimate uses a default that errs high. Pure. */
export const priceFrom = (p: UsedPrice | null | undefined): string =>
  !p ? 'No price found. Estimates use a default that errs high. State yours in its role.' : p.source === 'config' ? 'your price, from the role' : `list price as of ${p.asOf}${p.from === 'vendor' ? ', from the vendor’s page' : ''}`

const KEY_SAYS = (set: boolean | null, auth: 'key' | 'google-adc') => (auth === 'google-adc' ? 'a Google Cloud sign-in, no key' : set === null ? 'not read here' : set ? 'set' : 'not set')

export function ModelsSettings({ models, save, prices = null, names: settingNames = {} }: { models: ModelsState; /** Resolves when saved; rejects with what is wrong. Without one the page is a recording. */ save?: (patch: ModelsPatch) => Promise<void>; /** The price list in use, so a role's model is chosen from its provider's listed models. */ prices?: HostPrices | null; /** Each model setting's name in plain words, by its key in the file. */ names?: Record<string, string> }) {
  const [roles, setRoles] = useState<RoleRow[]>(() => rolesOf(models))
  const [own, setOwn] = useState<ProviderRow[]>(() => ownOf(models))
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)
  // The file as it is read again after a save is what the form shows, unless a new change was begun meanwhile.
  const stamp = JSON.stringify([models.roles, models.providers])
  useEffect(() => {
    const pending = modelsPatch(models, roles, own)
    if (pending.roles || pending.providers) return
    setRoles(rolesOf(models))
    setOwn(ownOf(models))
  }, [stamp])

  const patch = modelsPatch(models, roles, own)
  const view = spendView(models)
  const over = models.cap.parent
  const labelOf = (name: string) => models.providers.find((p) => p.name === name)?.label ?? name
  const changed = Boolean(patch.roles || patch.providers)
  const names = [...models.providers.map((p) => p.name), ...own.filter((p) => p.added && p.name.trim() && !p.removed).map((p) => p.name.trim())]
  const box = 'w-full min-w-0 rounded border border-line bg-bg px-2 py-1.5 font-mono text-[14px] text-ink focus:border-ink-3 focus:outline-none disabled:bg-surface-2'
  const role = (i: number, to: Partial<RoleRow>) => (setRoles((x) => x.map((r, n) => (n === i ? { ...r, ...to } : r))), setSaid(null))
  const prov = (i: number, to: Partial<ProviderRow>) => (setOwn((x) => x.map((p, n) => (n === i ? { ...p, ...to } : p))), setSaid(null))
  const provider = (name: string) => models.providers.find((p) => p.name === name)
  const head = 'text-[15px] font-semibold text-ink'
  // The list price of a role's model, shown in its empty price fields: what is used until the person states their own.
  const listOf = (r: RoleRow) => models.roles.find((x) => x.name === r.name && x.provider === r.provider && x.model === r.model.trim())?.list ?? null

  return (
    <Part title="Models and spend" icon={KeyRound} aside={<span className="font-mono text-[14px] text-ink-2">{models.file}</span>}>
      <Panel className="space-y-6 px-5 py-4">
        {models.problem && (
          <p className="text-[15.5px] text-warn" role="alert">
            The file does not load. {models.problem}
          </p>
        )}
        <Explain
          id={SPEND_HASH}
          className="scroll-mt-48 space-y-4"
          title="Spend and cap"
          more={
            <>
              <p>One cap covers every provider you pay by key, 20 US dollars a calendar month until you change it. Every paid command and every question to Ask counts toward it, each priced at its provider’s own prices, so switching providers keeps the same budget.</p>
              <p>At the cap no paid command starts, a run stops between calls, and they start again when the month turns. A Claude Code or Codex sign-in is not counted.</p>
              <p>{over ? `Each provider’s figure is this project’s own share for ${monthName(models.month)}, from its spend ledger.` : `The count is this repo’s spend ledger for ${monthName(models.month)}, not your provider’s bill: what other tools spend on the same key is not seen here.`}</p>
            </>
          }
        >
          <div className="space-y-2">
            <h3 className={head}>Spend and cap</h3>
            {over && (
              <p className="text-[15px] leading-snug text-ink" data-parent-cap>
                {over.name} holds this cap for every station it hosts, and the figure counts everything {over.name} has spent this month, here and elsewhere.{' '}
                {over.settingsHref && (
                  <a href={over.settingsHref} className="text-accent underline underline-offset-2 hover:text-ink">
                    Change it in {over.name}
                  </a>
                )}
              </p>
            )}
            <p className="text-[14.5px] leading-snug text-ink-2">One cap a month across every provider you pay by key.</p>
          </div>
          <SpendCapForm cap={view.cap} reached="The cap is reached, so no paid command or question starts on a model key." onSave={over ? undefined : save && ((monthlyUsd) => save({ monthlyUsd }))} />
          <SpendShares providers={view.providers.map((p, i) => ({ ...p, hasKey: models.providers[i].keySet ?? undefined }))} />
        </Explain>

        <Explain
          className="space-y-2"
          title="The models this Stack calls"
          more={
            <>
              <p>Each is a role in the file or a model id. Ask may also run on a sign-in on this machine, which has no key.</p>
              <p>A key goes only to the host shown, and it is never shown, stored or sent to this page. The page sees the name of its variable and whether that variable is set.</p>
              {models.pricesAsOf && <p>A list price comes from the price list this release ships, built on {models.pricesAsOf}. It is the standard price at the base tier, not your bill. Where a provider states what a call cost, as OpenRouter does, that figure is used. If you pay another price, state it in the model’s role and yours is used.</p>}
            </>
          }
        >
          <h3 className={head}>The models this Stack calls</h3>
          <p className="text-[14.5px] leading-snug text-ink-2">Where each call and its key go. A key is never shown here.</p>
          {models.used.length === 0 ? (
            <p className="text-[15.5px] text-ink-2">No model is named yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[38rem] border-collapse text-[15px]">
                <thead>
                  <tr className="text-left text-[13.5px] text-ink-3">
                    <th className="py-1.5 pr-4 font-semibold">Setting</th>
                    <th className="py-1.5 pr-4 font-semibold">Named</th>
                    <th className="py-1.5 pr-4 font-semibold">Goes to</th>
                    <th className="py-1.5 pr-4 font-semibold">Key</th>
                    <th className="py-1.5 font-semibold">Price, a million tokens</th>
                  </tr>
                </thead>
                <tbody>
                  {models.used.map((u, i) => {
                    const p = provider(u.provider)
                    const on = u.signIn ? signInOf(u.name) : null
                    return (
                      <tr key={`${u.as}-${u.name}-${i}`} className="border-t border-line align-top">
                        <td className="py-2 pr-4 text-ink-2">{settingNames[u.as] ?? u.as}</td>
                        <td className="py-2 pr-4 font-mono text-[14px] text-ink">
                          {u.name}
                          {u.role && <span className="ml-2 font-sans text-[13.5px] text-ink-3">a role</span>}
                        </td>
                        <td className="py-2 pr-4 text-ink">{u.problem ? <span className="text-warn">{u.problem}</span> : on ? `${on.vendor}, through ${on.bin} on this machine` : p ? `${u.model} at ${p.label}` : u.provider}</td>
                        <td className="py-2 pr-4 text-ink">
                          {on && <span className="text-ink-2">your {on.name} sign-in, no key</span>}
                          {p && (
                            <>
                              {p.keyEnv && <span className="font-mono text-[14px]">{p.keyEnv}</span>} <span className={p.keySet === false ? 'text-warn' : 'text-ink-2'}>{KEY_SAYS(p.keySet, p.auth)}</span>
                            </>
                          )}
                        </td>
                        <td className="py-2 text-ink">
                          {on ? (
                            <span className="text-ink-2">on that plan, not priced here</span>
                          ) : u.problem ? null : u.price ? (
                            <>
                              {perMillion(u.price)} <span className="block text-[13.5px] text-ink-2">{priceFrom(u.price)}</span>
                            </>
                          ) : (
                            <span className="text-[14px] text-ink-2">{priceFrom(null)}</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {models.providers
            .filter((p) => p.needsAllow && models.used.some((u) => u.provider === p.name))
            .map((p) => (
              <p key={p.name} className="text-[14.5px] text-ink">
                {p.keyEnv} would go to {p.host}, which is not that key’s own provider. A command starts only when you allow it yourself, with <span className="font-mono text-[13.5px]">--allow-hosts {p.host}</span>.
              </p>
            ))}
        </Explain>

        <Explain
          className="space-y-2"
          title="Roles"
          more={
            <>
              <p>A role is a name that stands for a model on a provider, with its prices in US dollars a million tokens where the provider does not state a call’s cost.</p>
              <p>An empty price shows the list price, which is used until you type your own. Any setting that takes a model takes a role.</p>
            </>
          }
        >
          <h3 className={head}>Roles</h3>
          <p className="text-[14.5px] leading-snug text-ink-2">A name for a model on a provider, with your own prices.</p>
          {roles.length === 0 && <p className="text-[15.5px] text-ink-2">No role yet. Without one, a model is an id on OpenRouter.</p>}
          <ul className="space-y-2">
            {roles.map((r, i) => (
              <li key={i} className={`grid items-end gap-2 @2xl:grid-cols-[minmax(0,3fr)_minmax(0,3fr)_minmax(0,5fr)_minmax(0,2fr)_minmax(0,2fr)_auto] ${r.removed ? 'opacity-50' : ''}`}>
                <label className="block text-[13.5px] text-ink-2">
                  Name
                  <input type="text" value={r.name} disabled={!save || !r.added || r.removed} onChange={(e) => role(i, { name: e.target.value })} className={box} />
                </label>
                <label className="block text-[13.5px] text-ink-2">
                  Provider
                  <select value={r.provider} disabled={!save || r.removed} onChange={(e) => role(i, { provider: e.target.value })} className={box}>
                    {[...new Set([...names, r.provider])].map((n) => (
                      <option key={n} value={n}>
                        {labelOf(n)}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="block text-[13.5px] text-ink-2">
                  Model id
                  <ModelSelect label={`Model id of the role ${r.name || 'being added'}`} value={r.model} disabled={!save || r.removed} options={providerOptions(prices, r.provider)} placeholder="the id the provider is asked for" onChange={(v) => role(i, { model: v })} />
                </div>
                <label className="block text-[13.5px] text-ink-2">
                  In
                  <input type="number" inputMode="decimal" min={0} step="any" value={r.inPerM} placeholder={listOf(r) ? String(listOf(r)!.inPerM) : ''} disabled={!save || r.removed} onChange={(e) => role(i, { inPerM: e.target.value })} className={box} />
                </label>
                <label className="block text-[13.5px] text-ink-2">
                  Out
                  <input type="number" inputMode="decimal" min={0} step="any" value={r.outPerM} placeholder={listOf(r) ? String(listOf(r)!.outPerM) : ''} disabled={!save || r.removed} onChange={(e) => role(i, { outPerM: e.target.value })} className={box} />
                </label>
                {save && (
                  <Act icon={Trash2} onClick={() => (r.added ? (setRoles((x) => x.filter((_, n) => n !== i)), setSaid(null)) : role(i, { removed: !r.removed }))}>
                    {r.removed ? 'Keep' : 'Remove'}
                  </Act>
                )}
              </li>
            ))}
          </ul>
          {save && (
            <Act icon={Plus} onClick={() => (setRoles((x) => [...x, { name: '', provider: names[0] ?? 'openrouter', model: '', inPerM: '', outPerM: '', added: true }]), setSaid(null))}>
              Add a role
            </Act>
          )}
        </Explain>

        <Explain
          className="space-y-2"
          title="Providers"
          more={
            <>
              <p>Four are built in. Any other endpoint in the OpenAI chat format is one you add, with its address and the name of the variable that holds its key. The address is https, and the variable’s name ends in _API_KEY.</p>
              <p>A key is set in your shell or in the repo’s .env, which stays out of git. It is never typed here.</p>
            </>
          }
        >
          <h3 className={head}>Providers</h3>
          <p className="text-[14.5px] leading-snug text-ink-2">Four built in. Add any endpoint in the OpenAI chat format.</p>
          <ul className="space-y-1 text-[15px] text-ink">
            {models.providers
              .filter((p) => p.builtIn || p.auth !== 'key')
              .map((p) => (
                <li key={p.name}>
                  {p.label} at {p.host}
                  {p.keyEnv && (
                    <>
                      , key <span className="font-mono text-[14px]">{p.keyEnv}</span>
                    </>
                  )}{' '}
                  <span className="text-ink-2">({KEY_SAYS(p.keySet, p.auth)})</span>
                </li>
              ))}
          </ul>
          <ul className="space-y-2">
            {own.map((p, i) => (
              <li key={i} className={`grid items-end gap-2 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,5fr)_minmax(0,3fr)_auto] ${p.removed ? 'opacity-50' : ''}`}>
                <label className="block text-[13.5px] text-ink-2">
                  Name
                  <input type="text" value={p.name} disabled={!save || !p.added || p.removed} onChange={(e) => prov(i, { name: e.target.value })} className={box} />
                </label>
                <label className="block text-[13.5px] text-ink-2">
                  Address, up to the version
                  <input type="text" value={p.baseUrl} disabled={!save || p.removed} onChange={(e) => prov(i, { baseUrl: e.target.value })} placeholder="https://gateway.example.com/v1" className={box} />
                </label>
                <label className="block text-[13.5px] text-ink-2">
                  Key’s variable {!p.added && <span className="text-ink-3">({KEY_SAYS(provider(p.name)?.keySet ?? null, 'key')})</span>}
                  <input type="text" value={p.keyEnv} disabled={!save || p.removed} onChange={(e) => prov(i, { keyEnv: e.target.value })} placeholder="GATEWAY_API_KEY" className={box} />
                </label>
                {save && (
                  <Act icon={Trash2} onClick={() => (p.added ? (setOwn((x) => x.filter((_, n) => n !== i)), setSaid(null)) : prov(i, { removed: !p.removed }))}>
                    {p.removed ? 'Keep' : 'Remove'}
                  </Act>
                )}
              </li>
            ))}
          </ul>
          {save && (
            <Act icon={Plus} onClick={() => (setOwn((x) => [...x, { name: '', baseUrl: '', keyEnv: '', added: true }]), setSaid(null))}>
              Add a provider
            </Act>
          )}
        </Explain>

        <section className="space-y-2 border-t border-line pt-4" aria-live="polite">
          {!save ? (
            <Recorded>In the station on your own machine, a change here is shown as a change to {models.file} and saved to it. A key is set in your shell or in the repo’s .env, never here.</Recorded>
          ) : changed ? (
            <>
              <Inset>
                <Raw>{patchLines(models.file, patch)}</Raw>
              </Inset>
              <div className="flex flex-wrap items-center gap-2">
                <Act
                  primary
                  onClick={() =>
                    save(patch).then(
                      () => setSaid({ ok: true, text: `Saved to ${models.file}. Every Stack in this repo reads the same file.` }),
                      (e: Error) => setSaid({ ok: false, text: `Not saved, and the file is as it was. ${e.message}` }),
                    )
                  }
                >
                  Save the change
                </Act>
                <Act onClick={() => (setRoles(rolesOf(models)), setOwn(ownOf(models)), setSaid(null))}>Discard</Act>
              </div>
            </>
          ) : (
            !said && <p className="text-[15.5px] text-ink-2">No changes. A key is set in your shell or the repo’s .env, never here.</p>
          )}
          {said && (
            <p className={`text-[15.5px] ${said.ok ? 'text-ink' : 'text-warn'}`} role={said.ok ? undefined : 'alert'}>
              {said.text}
            </p>
          )}
        </section>
      </Panel>
    </Part>
  )
}
