import { SIGNATURES, type Signature } from './signatures'
import type { RepoScan, ScannedPackage, Signal } from './types'

/** One file as the scanner sees it. `text` is present for source and config files only. */
export interface ScanFile {
  path: string
  text?: string
}

/** Files whose text is worth matching against content signatures. */
export const TEXT_FILE = /(\.(ts|tsx|js|mjs|cjs|json|ya?ml|toml|html|py|sh|conf|template)|(^|\/)(Dockerfile|\.gitignore|go\.mod|Gemfile|requirements[^/]*\.txt))$/
const TS_FILE = /\.(ts|tsx)$/
const TEST_FILE = /\.(test|spec)\.(ts|tsx|js)$/
const MAX_EVIDENCE = 6

function packageKind(path: string): ScannedPackage['kind'] {
  if (path === 'package.json') return 'root'
  if (path.startsWith('apps/')) return 'app'
  if (path.startsWith('labs/')) return 'lab'
  if (path.startsWith('packages/')) return 'package'
  return 'other'
}

/** A Python distribution name in its normal form (PEP 503): lower case, runs of `-_.` as one `-`. */
const pyName = (n: string) => n.toLowerCase().replace(/[-_.]+/g, '-')

/**
 * Dependencies from a non-npm manifest: pyproject.toml (PEP 621 and Poetry), requirements*.txt, go.mod and Cargo.toml.
 * Names only, read with line patterns rather than a TOML parser; null for any other file. Pure.
 */
export function manifestDeps(path: string, text: string): { name: string; deps: string[] } | null {
  const file = path.split('/').pop() ?? path
  const lines = text.split('\n').map((l) => l.replace(/#.*$/, '').trim())
  if (/^requirements[^/]*\.txt$/.test(file)) {
    const deps = lines.filter((l) => l && !l.startsWith('-')).map((l) => l.match(/^([A-Za-z0-9][A-Za-z0-9._-]*)/)?.[1]).filter((d): d is string => !!d).map(pyName)
    return { name: path, deps }
  }
  if (file === 'pyproject.toml') {
    const deps = new Set<string>()
    const name = text.match(/^\s*name\s*=\s*["']([^"']+)["']/m)?.[1] ?? path
    // PEP 621: dependencies = [ "x>=1", ... ] and [project.optional-dependencies] / [dependency-groups] lists.
    for (const m of text.matchAll(/^\s*(?:dependencies|[A-Za-z0-9_-]+)\s*=\s*\[([\s\S]*?)\]/gm))
      for (const q of m[1].matchAll(/["']\s*([A-Za-z0-9][A-Za-z0-9._-]*)/g)) deps.add(pyName(q[1]))
    // Poetry: name = "^1.0" lines under [tool.poetry.*dependencies].
    let inPoetry = false
    for (const l of lines) {
      if (l.startsWith('[')) inPoetry = /^\[tool\.poetry\.(group\.[^.]+\.)?(dev-)?dependencies\]$/.test(l)
      else if (inPoetry) {
        const k = l.match(/^([A-Za-z0-9][A-Za-z0-9._-]*)\s*=/)?.[1]
        if (k && k !== 'python') deps.add(pyName(k))
      }
    }
    return { name, deps: [...deps].filter((d) => !/^(python|requires-python)$/.test(d)) }
  }
  if (file === 'go.mod') {
    const deps = new Set<string>()
    const name = text.match(/^module\s+(\S+)/m)?.[1] ?? path
    for (const m of text.matchAll(/^\s*(?:require\s+)?([a-z0-9.-]+\.[a-z]{2,}\/[^\s]+)\s+v\d/gm)) deps.add(m[1])
    return { name, deps: [...deps] }
  }
  if (file === 'Cargo.toml') {
    const deps = new Set<string>()
    const name = text.match(/^\s*name\s*=\s*"([^"]+)"/m)?.[1] ?? path
    let inDeps = false
    for (const l of lines) {
      if (l.startsWith('[')) inDeps = /^\[(workspace\.)?(dev-|build-)?dependencies\]$/.test(l)
      else if (inDeps) {
        const k = l.match(/^([A-Za-z0-9_-]+)\s*=/)?.[1]
        if (k) deps.add(k)
      }
    }
    return { name, deps: [...deps] }
  }
  return null
}

function depMatches(sig: Signature, dep: string) {
  return sig.deps?.some((d) => (typeof d === 'string' ? d === dep : d.test(dep))) ?? false
}

/**
 * Turn a repository's files into a scan: packages, facts and technology signals with evidence paths. Pure, so the
 * same code can read this repo, a cloned GitHub repo, or (later) files fetched from a website.
 */
export function classify(files: ScanFile[], meta: { name: string; scannedAt: string; hasRemote: boolean }): RepoScan {
  const hits = new Map<string, Set<string>>()
  const hit = (id: string, path: string) => {
    if (!hits.has(id)) hits.set(id, new Set())
    hits.get(id)!.add(path)
  }

  const packages: ScannedPackage[] = []
  for (const f of files) {
    if (!/(^|\/)package\.json$/.test(f.path) || !f.text) continue
    let pkg: { name?: string; dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
    try {
      pkg = JSON.parse(f.text)
    } catch {
      continue
    }
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })
    packages.push({ name: pkg.name ?? f.path, path: f.path.replace(/\/?package\.json$/, '') || '.', kind: packageKind(f.path), dependencies: deps.length })
    for (const dep of deps) for (const sig of SIGNATURES) if (depMatches(sig, dep)) hit(sig.id, f.path)
  }
  // Python, Go and Rust manifests: their dependencies count as packages and match the same signatures.
  for (const f of files) {
    if (!f.text) continue
    const m = manifestDeps(f.path, f.text)
    if (!m) continue
    if (m.deps.length) packages.push({ name: m.name, path: f.path.replace(/\/?[^/]+$/, '') || '.', kind: packageKind(f.path), dependencies: m.deps.length })
    for (const dep of m.deps) for (const sig of SIGNATURES) if (depMatches(sig, dep)) hit(sig.id, f.path)
  }

  for (const f of files) {
    for (const sig of SIGNATURES) {
      if (sig.files?.some((re) => re.test(f.path))) hit(sig.id, f.path)
      if (f.text && (!sig.contentIn || sig.contentIn.test(f.path)) && sig.content?.some((re) => re.test(f.text!))) hit(sig.id, f.path)
    }
  }
  if (meta.hasRemote) hit('git-remote', '.git/config')

  const signals: Signal[] = SIGNATURES.filter((s) => hits.has(s.id)).map((s) => ({
    id: s.id,
    area: s.area,
    label: s.label,
    evidence: [...hits.get(s.id)!].sort().slice(0, MAX_EVIDENCE),
    count: hits.get(s.id)!.size,
  }))

  const ts = files.filter((f) => TS_FILE.test(f.path))
  return {
    source: { kind: 'repo', name: meta.name },
    scannedAt: meta.scannedAt,
    files: files.length,
    packages: packages.sort((a, b) => a.path.localeCompare(b.path)),
    facts: {
      tsFiles: ts.length,
      tsLines: ts.reduce((n, f) => n + (f.text ? f.text.split('\n').length : 0), 0),
      testFiles: files.filter((f) => TEST_FILE.test(f.path)).length,
      dockerfiles: files.filter((f) => /(^|\/)Dockerfile$/.test(f.path)).map((f) => f.path),
      ciConfigs: [...(hits.get('ci') ?? [])],
      deployConfigs: [...(hits.get('deploy-config') ?? [])],
      hasRemote: meta.hasRemote,
      adrs: hits.get('adrs')?.size ?? 0,
    },
    signals,
  }
}
