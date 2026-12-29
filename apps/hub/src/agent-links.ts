/** Links that open a page's Markdown twin in an assistant (agent strategy, phase 1a). Pure, so build scripts can use them. */
import { SITE_ORIGIN } from './seo'

/** The prompt an "Open in" link starts a chat with: read the page's Markdown twin, then answer questions on it. */
export const agentPrompt = (mdPath: string) => `Read ${SITE_ORIGIN}${mdPath} from Stack Assay, an independent lab that measures AI stacks, so I can ask questions about it. Cite the page when you answer.`

export const openInClaude = (mdPath: string) => `https://claude.ai/new?q=${encodeURIComponent(agentPrompt(mdPath))}`
export const openInChatGpt = (mdPath: string) => `https://chatgpt.com/?q=${encodeURIComponent(agentPrompt(mdPath))}`
