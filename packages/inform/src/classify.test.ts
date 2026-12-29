import { describe, expect, it } from 'vitest'
import { classify, manifestDeps } from './classify'

const ids = (files: { path: string; text?: string }[]) => classify(files, { name: 'x', scannedAt: '2026-11-23', hasRemote: false }).signals.map((s) => s.id)

describe('manifestDeps', () => {
  it('reads PEP 621 and Poetry pyproject dependencies, normalised', () => {
    const pep = '[project]\nname = "agent"\ndependencies = [\n  "Anthropic>=0.40",\n  "langchain_core",\n  "pydantic[email]",\n]\n[project.optional-dependencies]\ndev = ["pytest", "ruff"]\n'
    expect(manifestDeps('pyproject.toml', pep)).toEqual({ name: 'agent', deps: ['anthropic', 'langchain-core', 'pydantic', 'pytest', 'ruff'] })
    const poetry = '[tool.poetry]\nname = "svc"\n[tool.poetry.dependencies]\npython = "^3.12"\nFastAPI = "^0.115"\n[tool.poetry.group.dev.dependencies]\nmypy = "*"\n'
    expect(manifestDeps('pyproject.toml', poetry)?.deps.sort()).toEqual(['fastapi', 'mypy'])
  })
  it('reads requirements, go.mod and Cargo.toml', () => {
    expect(manifestDeps('svc/requirements-dev.txt', '# tools\nopenai==1.2\n-r base.txt\nsqlalchemy[asyncio]>=2\n')?.deps).toEqual(['openai', 'sqlalchemy'])
    expect(manifestDeps('go.mod', 'module example.com/x\n\nrequire (\n\tgithub.com/gin-gonic/gin v1.10.0\n\tgithub.com/jackc/pgx/v5 v5.7.1 // indirect\n)\n')?.deps).toEqual(['github.com/gin-gonic/gin', 'github.com/jackc/pgx/v5'])
    expect(manifestDeps('Cargo.toml', '[package]\nname = "x"\n[dependencies]\naxum = "0.8"\nserde = { version = "1" }\n[dev-dependencies]\nrusqlite = "0.32"\n')?.deps).toEqual(['axum', 'serde', 'rusqlite'])
    expect(manifestDeps('README.md', 'anything')).toBeNull()
  })
  it('turns a Python agent repo into signals, not just "Python"', () => {
    const got = ids([{ path: 'pyproject.toml', text: '[project]\nname = "a"\ndependencies = ["anthropic", "langgraph", "psycopg", "mcp", "langfuse"]\n' }])
    expect(got).toEqual(expect.arrayContaining(['python', 'anthropic-sdk', 'agent-frameworks', 'postgres', 'mcp', 'llm-observability']))
  })
})

describe('website signals', () => {
  it('reads CDNs from headers and services from the page', () => {
    const headers = JSON.stringify({ 'x-azure-ref': 'r', 'x-edgescape-location': 'US', 'strict-transport-security': 'max-age=1', 'x-powered-by': 'Next.js' })
    const page = '<script src="https://www.clarity.ms/tag/x"></script><script src="https://cdn.cookielaw.org/s.js"></script><script src="https://cdn.segment.com/a.js"></script>'
    const got = ids([{ path: 'site/headers.json', text: headers }, { path: 'site/index.html', text: page }])
    expect(got).toEqual(expect.arrayContaining(['site-azure', 'site-akamai', 'site-security-headers', 'site-nextjs', 'site-session-replay', 'site-consent', 'site-product-analytics']))
    expect(got.filter((i) => i === 'site-nextjs')).toHaveLength(1)
  })
  it('does not read website rules into a repo', () => {
    expect(ids([{ path: 'src/app.ts', text: 'fetch("https://cdn.segment.com/x")' }])).not.toContain('site-product-analytics')
  })
})
