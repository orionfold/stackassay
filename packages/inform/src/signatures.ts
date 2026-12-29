import type { InformArea } from './types'

/**
 * How the scanner recognises technology. A signature matches a dependency name, a file path, or a pattern in
 * source text, and yields one signal. Extend this table to teach the scanner new stacks.
 */
export interface Signature {
  id: string
  area: InformArea
  label: string
  deps?: (string | RegExp)[]
  files?: RegExp[]
  /** Matched against the text of source and config files. */
  content?: RegExp[]
  /** Limit `content` to these paths (e.g. a config file's name), so source that merely mentions the pattern does not count. */
  contentIn?: RegExp
}

const SITE = /^site\//
const SITE_HEADERS = /^site\/headers\.json$/

export const SIGNATURES: Signature[] = [
  // runtime
  { id: 'react', area: 'runtime', label: 'React', deps: ['react'] },
  { id: 'vue', area: 'runtime', label: 'Vue', deps: ['vue'] },
  { id: 'svelte', area: 'runtime', label: 'Svelte', deps: ['svelte'] },
  { id: 'nextjs', area: 'runtime', label: 'Next.js', deps: ['next'] },
  { id: 'vite', area: 'runtime', label: 'Vite', deps: ['vite'] },
  { id: 'typescript', area: 'runtime', label: 'TypeScript', deps: ['typescript'] },
  { id: 'hono', area: 'runtime', label: 'Hono (Node HTTP service)', deps: ['hono'] },
  { id: 'express', area: 'runtime', label: 'Web framework (Express, FastAPI, Flask, Django, Gin, Axum)', deps: ['fastapi', 'flask', 'django', 'starlette', 'github.com/gin-gonic/gin', 'github.com/labstack/echo/v4', 'github.com/gofiber/fiber/v2', 'axum', 'actix-web', 'express'] },
  { id: 'node-scripts', area: 'runtime', label: 'Node scripts (tsx)', deps: ['tsx'] },
  { id: 'python', area: 'runtime', label: 'Python', files: [/(^|\/)(pyproject\.toml|requirements\.txt)$/] },
  { id: 'pnpm-workspace', area: 'runtime', label: 'pnpm workspace (monorepo)', files: [/^pnpm-workspace\.yaml$/] },
  // contract
  { id: 'zod', area: 'contract', label: 'Typed schemas (zod, Pydantic, serde)', deps: ['pydantic', 'serde', 'zod'] },
  { id: 'typed-track-data', area: 'contract', label: 'Typed research data (Track contract)', content: [/:\s*Track\s*=\s*\{/] },
  // execution
  { id: 'docker', area: 'execution', label: 'Docker containers', files: [/(^|\/)Dockerfile$/, /(^|\/)(docker-)?compose\.ya?ml$/] },
  { id: 'onnx', area: 'execution', label: 'On-device ML (ONNX / transformers.js)', deps: ['onnxruntime-node', 'onnxruntime-web', '@huggingface/transformers'] },
  { id: 'playwright', area: 'execution', label: 'Playwright browsers', deps: ['pytest-playwright', 'playwright', '@playwright/test'] },
  // protocol
  { id: 'mcp', area: 'protocol', label: 'MCP', deps: ['mcp', 'fastmcp', 'github.com/modelcontextprotocol/go-sdk', 'github.com/mark3labs/mcp-go', 'rmcp', '@modelcontextprotocol/sdk'] },
  { id: 'web-bot-auth', area: 'protocol', label: 'Web Bot Auth', deps: ['web-bot-auth'] },
  { id: 'local-http-bridge', area: 'protocol', label: 'Local HTTP model bridge', content: [/serve\(\{\s*fetch:\s*app\.fetch/] },
  // safety
  { id: 'egress-gateway', area: 'safety', label: 'Internal network with an egress gateway', content: [/internal:\s*true/, /'network',\s*'create',\s*'--internal'/] },
  { id: 'gitignored-env', area: 'safety', label: 'Secrets in a gitignored .env', content: [/^\.env$/m] },
  { id: 'sandboxed-iframe', area: 'safety', label: 'Sandboxed iframes', content: [/sandbox="allow-script[s]/] },
  // model
  { id: 'claude-cli', area: 'model', label: 'Claude Code CLI (subscription)', content: [/spawn\(\s*['"]claude['"]/] },
  { id: 'openrouter', area: 'model', label: 'OpenRouter API', content: [/openrouter\.ai\/api/] },
  { id: 'anthropic-sdk', area: 'model', label: 'Anthropic SDK', deps: ['anthropic', 'claude-agent-sdk', 'github.com/anthropics/anthropic-sdk-go', '@anthropic-ai/sdk', '@anthropic-ai/claude-agent-sdk'] },
  { id: 'openai-sdk', area: 'model', label: 'OpenAI SDK', deps: ['github.com/openai/openai-go', 'async-openai', 'openai'] },
  // data
  { id: 'json-traces', area: 'data', label: 'Recorded traces as JSON in git', files: [/\/traces\/[^/]+\.json$/] },
  { id: 'postgres', area: 'data', label: 'Postgres', deps: ['psycopg', 'psycopg2', 'psycopg2-binary', 'asyncpg', 'sqlalchemy', 'sqlmodel', 'github.com/jackc/pgx/v5', 'github.com/lib/pq', 'sqlx', 'diesel', 'pg', 'postgres', '@neondatabase/serverless', 'drizzle-orm', '@prisma/client'] },
  { id: 'sqlite', area: 'data', label: 'SQLite', deps: ['aiosqlite', 'rusqlite', 'github.com/mattn/go-sqlite3', 'modernc.org/sqlite', 'better-sqlite3', '@libsql/client'] },
  { id: 'object-storage', area: 'data', label: 'Object storage', deps: ['boto3', 'google-cloud-storage', 'github.com/aws/aws-sdk-go-v2/service/s3', 'aws-sdk-s3', '@aws-sdk/client-s3'] },
  // design (component libraries, tokens and accessibility checks; ADR 0012)
  { id: 'tailwind', area: 'design', label: 'Tailwind CSS', deps: ['tailwindcss'] },
  { id: 'primer', area: 'design', label: 'Primer (GitHub)', deps: ['@primer/react', '@primer/primitives', '@primer/css'] },
  { id: 'fluent', area: 'design', label: 'Fluent 2 (Microsoft)', deps: [/^@fluentui\//] },
  { id: 'carbon', area: 'design', label: 'Carbon (IBM)', deps: [/^@carbon\//] },
  { id: 'mui', area: 'design', label: 'Material UI', deps: ['@mui/material', '@mui/joy'] },
  { id: 'chakra', area: 'design', label: 'Chakra UI', deps: ['@chakra-ui/react'] },
  { id: 'mantine', area: 'design', label: 'Mantine', deps: ['@mantine/core'] },
  { id: 'antd', area: 'design', label: 'Ant Design', deps: ['antd'] },
  { id: 'radix', area: 'design', label: 'Radix primitives', deps: [/^@radix-ui\//] },
  { id: 'shadcn', area: 'design', label: 'shadcn/ui', content: [/ui\.shadcn\.com\/schema/], contentIn: /(^|\/)components\.json$/ },
  { id: 'dtcg-tokens', area: 'design', label: 'Design tokens (DTCG format)', files: [/\.tokens(\.json)?$/], content: [/"\$value"\s*:/], contentIn: /\.json$/ },
  { id: 'token-build', area: 'design', label: 'Token build (Terrazzo / Style Dictionary)', deps: [/^@terrazzo\//, 'style-dictionary'] },
  { id: 'charts', area: 'design', label: 'Charts (D3, Recharts, Vega, ECharts…)', deps: ['d3', /^d3-/, 'recharts', /^@visx\//, 'chart.js', 'echarts', 'vega', 'vega-lite', '@observablehq/plot'] },
  { id: 'diagrams', area: 'design', label: 'Diagrams as text (Mermaid, D2, Isoflow)', deps: ['mermaid', '@terrastruct/d2', 'isoflow', 'fossflow'] },
  { id: 'three-d', area: 'design', label: '3D scenes (three.js)', deps: ['three', '@react-three/fiber'] },
  { id: 'motion', area: 'design', label: 'Animation and programmatic video (Motion, GSAP, Remotion)', deps: ['motion', 'framer-motion', 'gsap', 'remotion', /^@remotion\//] },
  { id: 'a11y-gate', area: 'design', label: 'Accessibility gate on built pages (axe-core in a browser)', content: [/axe\.run\(/], contentIn: /^(scripts|tests?|e2e)\/[^/]+\.(m?js|ts)$/ },
  { id: 'tell-gate', area: 'design', label: 'AI design tell check (Impeccable, Hallmark sloplint, pixelslop or a computed-style rule set)', deps: ['impeccable', 'pixelslop'], content: [/impeccable\s+detect|sloplint|pixelslop|detectTells\(/], contentIn: /^(scripts|tests?|e2e)\/[^/]+\.(m?js|ts)$|(^|\/)package\.json$|^\.github\/workflows\/.+\.ya?ml$/ },
  { id: 'axe-core', area: 'design', label: 'Accessibility audits (axe-core)', deps: ['axe-core', '@axe-core/playwright', '@axe-core/react', 'jest-axe', 'vitest-axe'] },
  // hosting
  { id: 'deploy-config', area: 'hosting', label: 'Deploy configuration', files: [/(^|\/)(vercel\.json|netlify\.toml|wrangler\.toml|wrangler\.jsonc?|fly\.toml|render\.yaml|app\.yaml)$/] },
  { id: 'static-site-build', area: 'hosting', label: 'One static site build (hub and labs)', content: [/cpSync\(dist, join\(out, base\)/] },
  { id: 'multi-page', area: 'hosting', label: 'Pages with their own URLs (multi-page build or a router)', deps: ['react-router', 'react-router-dom', '@tanstack/react-router', 'next', 'astro', '@remix-run/react', 'vue-router', '@sveltejs/kit'], content: [/rollupOptions:\s*\{\s*input:/], contentIn: /(^|\/)vite\.config\.[mc]?[jt]s$/ },
  { id: 'local-dev-only', area: 'hosting', label: 'Local dev servers only (Vite on localhost ports)', content: [/port:\s*5\d{3}\b/] },
  // commerce
  { id: 'payments', area: 'commerce', label: 'Payments', deps: ['github.com/stripe/stripe-go/v82', 'async-stripe', 'stripe', '@stripe/stripe-js', '@paddle/paddle-js', '@lemonsqueezy/lemonsqueezy.js'] },
  { id: 'auth', area: 'commerce', label: 'Accounts and sign-in', deps: ['@clerk/clerk-react', '@auth/core', 'next-auth', '@supabase/supabase-js', 'better-auth'] },
  // growth
  { id: 'analytics', area: 'growth', label: 'Analytics', deps: ['posthog', 'segment-analytics-python', 'posthog-js', 'plausible-tracker', '@vercel/analytics'], content: [/static\.cloudflareinsights\.com|plausible\.io\/js/] },
  { id: 'email-provider', area: 'growth', label: 'Email list or sending', deps: ['sendgrid', 'resend', 'postmark', '@sendgrid/mail'], content: [/buttondown\.(email|com)\/api|embed-subscrib[e]/] },
  // quality
  { id: 'vitest', area: 'quality', label: 'Vitest', deps: ['vitest'] },
  { id: 'oxlint', area: 'quality', label: 'oxlint', deps: ['oxlint'] },
  { id: 'eslint', area: 'quality', label: 'ESLint', deps: ['eslint'] },
  { id: 'adrs', area: 'quality', label: 'Architecture decision records', files: [/^docs\/decisions\/\d{4}-.+\.md$/] },
  { id: 'ci', area: 'quality', label: 'Continuous integration', files: [/^\.github\/workflows\/.+\.ya?ml$/, /^\.gitlab-ci\.yml$/, /^\.circleci\/config\.yml$/] },
  { id: 'git-remote', area: 'quality', label: 'Git remote' },
  // runtime: other languages, read from their manifests (classify.ts manifestDeps)
  { id: 'go', area: 'runtime', label: 'Go', files: [/(^|\/)go\.mod$/] },
  { id: 'rust', area: 'runtime', label: 'Rust', files: [/(^|\/)Cargo\.toml$/] },
  { id: 'ruby', area: 'runtime', label: 'Ruby', files: [/(^|\/)Gemfile$/] },
  { id: 'java', area: 'runtime', label: 'Java or Kotlin (JVM)', files: [/(^|\/)(pom\.xml|build\.gradle(\.kts)?)$/] },
  // model: agent frameworks and model gateways
  { id: 'agent-frameworks', area: 'model', label: 'Agent frameworks (LangChain, LangGraph, LlamaIndex, CrewAI, AutoGen, PydanticAI)', deps: ['langchain', 'langchain-core', 'langgraph', 'llama-index', 'llama-index-core', 'crewai', 'autogen-agentchat', 'pyautogen', 'pydantic-ai', 'smolagents', 'dspy', 'dspy-ai', '@langchain/core', 'langchain', '@langchain/langgraph', 'llamaindex', 'ai', '@mastra/core'] },
  { id: 'model-gateway', area: 'model', label: 'Model gateway (LiteLLM, Portkey, Vercel AI SDK)', deps: ['litellm', 'portkey-ai', 'ai', '@ai-sdk/openai', '@ai-sdk/anthropic'] },
  { id: 'google-genai', area: 'model', label: 'Google Gemini SDK', deps: ['google-genai', 'google-generativeai', '@google/genai', '@google/generative-ai'] },
  { id: 'local-models', area: 'model', label: 'Local models (Ollama, vLLM, transformers)', deps: ['ollama', 'vllm', 'transformers', 'torch', 'llama-cpp-python', 'ollama-ai-provider'] },
  // data: caches, queues, vector stores
  { id: 'redis', area: 'data', label: 'Redis', deps: ['redis', 'ioredis', '@upstash/redis', 'github.com/redis/go-redis/v9'] },
  { id: 'vector-db', area: 'data', label: 'Vector store (pgvector, Pinecone, Qdrant, Chroma, Weaviate)', deps: ['pgvector', 'pinecone', 'pinecone-client', '@pinecone-database/pinecone', 'qdrant-client', '@qdrant/js-client-rest', 'chromadb', 'weaviate-client', 'lancedb'] },
  { id: 'queue', area: 'execution', label: 'Job queue (Celery, BullMQ, Temporal, Inngest)', deps: ['celery', 'rq', 'dramatiq', 'bullmq', 'temporalio', '@temporalio/client', 'inngest', 'go.temporal.io/sdk'] },
  { id: 'kubernetes', area: 'hosting', label: 'Kubernetes manifests or Helm charts', files: [/(^|\/)Chart\.yaml$/, /(^|\/)(k8s|kubernetes|helm|charts)\/.+\.ya?ml$/] },
  { id: 'terraform', area: 'hosting', label: 'Infrastructure as code (Terraform, Pulumi)', files: [/\.tf$/, /(^|\/)Pulumi\.ya?ml$/] },
  // quality and observability
  { id: 'pytest', area: 'quality', label: 'pytest', deps: ['pytest'] },
  { id: 'python-lint', area: 'quality', label: 'Python lint and types (Ruff, mypy, Pyright)', deps: ['ruff', 'mypy', 'pyright', 'black'] },
  { id: 'observability', area: 'quality', label: 'Error and trace monitoring (Sentry, OpenTelemetry, Datadog)', deps: ['sentry-sdk', '@sentry/node', '@sentry/react', '@sentry/browser', '@sentry/nextjs', 'opentelemetry-api', 'opentelemetry-sdk', '@opentelemetry/api', '@opentelemetry/sdk-node', 'ddtrace', 'dd-trace', 'go.opentelemetry.io/otel'] },
  { id: 'llm-observability', area: 'quality', label: 'LLM tracing and evals (Langfuse, LangSmith, Braintrust, Arize)', deps: ['langfuse', 'langsmith', 'braintrust', 'arize-phoenix', 'openinference-instrumentation', 'promptfoo', 'deepeval', 'ragas'] },
  // A website, read from outside (Assay Platform): the page, its scripts and its response headers under site/.
  { id: 'site-nextjs', area: 'runtime', label: 'Next.js (seen in the page)', content: [/\/_next\/static\//, /"x-powered-by":\s*"next\.js"/i], contentIn: SITE },
  { id: 'site-nuxt', area: 'runtime', label: 'Nuxt (seen in the page)', content: [/\/_nuxt\//], contentIn: SITE },
  { id: 'site-react', area: 'runtime', label: 'React (seen in the page)', content: [/data-reactroot|__reactFiber|react-dom\.production/], contentIn: SITE },
  { id: 'site-wordpress', area: 'runtime', label: 'WordPress', content: [/\/wp-content\/|\/wp-includes\//], contentIn: SITE },
  { id: 'site-shopify', area: 'commerce', label: 'Shopify', content: [/cdn\.shopify\.com/], contentIn: SITE },
  { id: 'site-stripe', area: 'commerce', label: 'Stripe checkout', content: [/js\.stripe\.com/], contentIn: SITE },
  { id: 'site-cloudflare', area: 'hosting', label: 'Cloudflare', content: [/"server":\s*"cloudflare"|"cf-ray"/i], contentIn: SITE_HEADERS },
  { id: 'site-vercel', area: 'hosting', label: 'Vercel', content: [/"x-vercel-id"|"server":\s*"vercel"/i], contentIn: SITE_HEADERS },
  { id: 'site-netlify', area: 'hosting', label: 'Netlify', content: [/"x-nf-request-id"|"server":\s*"netlify"/i], contentIn: SITE_HEADERS },
  { id: 'site-google-analytics', area: 'growth', label: 'Google Analytics or Tag Manager', content: [/googletagmanager\.com|google-analytics\.com/], contentIn: SITE },
  { id: 'site-chat-widget', area: 'growth', label: 'Chat widget (Intercom, Crisp, HubSpot)', content: [/widget\.intercom\.io|client\.crisp\.chat|js\.hs-scripts\.com/], contentIn: SITE },
  { id: 'site-frameworks', area: 'runtime', label: 'Front-end framework in the page (Angular, Vue, SvelteKit, Astro, Gatsby, Remix)', content: [/\bng-version=|data-v-[0-9a-f]{8}|__sveltekit|astro-island|___gatsby|__remixContext|window\.__NUXT__/], contentIn: SITE },
  { id: 'site-builder', area: 'runtime', label: 'Site builder (Webflow, Framer, Squarespace, Wix)', content: [/data-wf-page|assets\.website-files\.com|framerusercontent\.com|static1\.squarespace\.com|static\.wixstatic\.com/], contentIn: SITE },
  { id: 'site-enterprise-cms', area: 'runtime', label: 'Enterprise CMS (Adobe Experience Manager, Sitecore, Drupal)', content: [/\/etc\.clientlibs\/|\/content\/dam\/|sitecore|Drupal\.settings|data-drupal-|name="generator" content="Drupal/i], contentIn: SITE },
  { id: 'site-headless-cms', area: 'data', label: 'Headless CMS (Contentful, Sanity, Storyblok, Prismic)', content: [/images\.ctfassets\.net|cdn\.sanity\.io|a\.storyblok\.com|images\.prismic\.io/], contentIn: SITE },
  { id: 'site-shopify-cdn', area: 'commerce', label: 'Shopify', content: [/shopifycdn\.com|cdn\.shopify\.com/], contentIn: SITE },
  { id: 'site-paddle', area: 'commerce', label: 'Paddle checkout', content: [/cdn\.paddle\.com/], contentIn: SITE },
  { id: 'site-auth', area: 'commerce', label: 'Hosted sign-in (Auth0, Clerk, Okta, Microsoft Entra)', content: [/\.auth0\.com|clerk\.[a-z0-9.-]+\/npm\/@clerk|\.clerk\.accounts\.dev|\.okta\.com|login\.microsoftonline\.com/], contentIn: SITE },
  { id: 'site-azure', area: 'hosting', label: 'Azure Front Door', content: [/"x-azure-ref"/i], contentIn: SITE_HEADERS },
  { id: 'site-akamai', area: 'hosting', label: 'Akamai', content: [/"x-akamai|"akamai-|"x-edgescape|"server":\s*"akamai/i], contentIn: SITE_HEADERS },
  { id: 'site-fastly', area: 'hosting', label: 'Fastly', content: [/"x-served-by":\s*"cache-|"fastly-|"x-fastly/i], contentIn: SITE_HEADERS },
  { id: 'site-cloudfront', area: 'hosting', label: 'Amazon CloudFront', content: [/"x-amz-cf-id"|"via":\s*"[^"]*cloudfront/i], contentIn: SITE_HEADERS },
  { id: 'site-google-cloud', area: 'hosting', label: 'Google Cloud', content: [/"via":\s*"1\.1 google"|"x-dc":\s*"gcp-|"server":\s*"(gws|Google Frontend)"/i], contentIn: SITE_HEADERS },
  { id: 'site-security-headers', area: 'safety', label: 'Security headers (HSTS, Content-Security-Policy)', content: [/"strict-transport-security"|"content-security-policy"/i], contentIn: SITE_HEADERS },
  { id: 'site-consent', area: 'safety', label: 'Cookie consent (OneTrust, Cookiebot, Osano)', content: [/cdn\.cookielaw\.org|optanon|consent\.cookiebot\.com|cmp\.osano\.com|wcpstatic\.microsoft\.com/i], contentIn: SITE },
  { id: 'site-product-analytics', area: 'growth', label: 'Product analytics (Segment, Amplitude, Mixpanel, PostHog, Heap, Plausible)', content: [/cdn\.segment\.com|cdn\.amplitude\.com|api2\.amplitude\.com|cdn\.mxpnl\.com|mixpanel\.com\/track|i\.posthog\.com|cdn\.heapanalytics\.com|plausible\.io/], contentIn: SITE },
  { id: 'site-session-replay', area: 'growth', label: 'Session replay and heatmaps (Clarity, Hotjar, FullStory)', content: [/clarity\.ms|static\.hotjar\.com|fullstory\.com\/s\/fs\.js|edge\.fullstory\.com/], contentIn: SITE },
  { id: 'site-tag-manager', area: 'growth', label: 'Enterprise tag management and analytics (Adobe, Tealium)', content: [/assets\.adobedtm\.com|omtrdc\.net|tags\.tiqcdn\.com/], contentIn: SITE },
  { id: 'site-experiments', area: 'growth', label: 'A/B tests and feature flags (Optimizely, LaunchDarkly, VWO, Statsig)', content: [/cdn\.optimizely\.com|app\.launchdarkly\.com|clientstream\.launchdarkly\.com|dev\.visualwebsiteoptimizer\.com|api\.statsig\.com|"x-abtest/i], contentIn: SITE },
  { id: 'site-marketing-automation', area: 'growth', label: 'Marketing automation and ad pixels (HubSpot, Marketo, LinkedIn, Meta)', content: [/js\.hsforms\.net|js\.hs-analytics\.net|munchkin\.marketo\.net|snap\.licdn\.com|connect\.facebook\.net/], contentIn: SITE },
  { id: 'site-forms', area: 'growth', label: 'Hosted forms (Typeform, Tally)', content: [/embed\.typeform\.com|tally\.so/], contentIn: SITE },
  { id: 'site-monitoring', area: 'quality', label: 'Front-end monitoring (Sentry, Datadog RUM, New Relic)', content: [/browser\.sentry-cdn\.com|ingest\.sentry\.io|datadoghq-browser-agent|www\.datadoghq-browser-agent\.com|js-agent\.newrelic\.com|bam\.nr-data\.net/], contentIn: SITE },
  { id: 'site-status-page', area: 'quality', label: 'Public status page', content: [/href="https?:\/\/status\.[a-z0-9.-]+|statuspage\.io|instatus\.com/], contentIn: SITE },
]
