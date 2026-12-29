import { ActionButton, ActionLink, ActionRow } from '@stackassay/lab-kit'
import { Check, Copy, FileText, MessageSquareText } from 'lucide-react'
import { useState } from 'react'
import { openInChatGpt, openInClaude } from './agent-links'

/**
 * The page's Markdown twin (agent strategy, phase 1a): view it, copy it, or open it in Claude or ChatGPT. Action
 * pills (lab-kit action.tsx), so a page keeps one primary action in the rectangular CTA buttons (DESIGN.md).
 */
export function AgentLinks({ md, className = '' }: { md: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copy = async () => {
    try {
      const res = await fetch(md)
      if (!res.ok) throw new Error(String(res.status))
      await navigator.clipboard.writeText(await res.text())
      setState('copied')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), 2500)
  }
  return (
    <ActionRow className={className}>
      <ActionLink href={md} icon={FileText}>
        Markdown
      </ActionLink>
      <ActionButton onClick={copy} icon={state === 'copied' ? Check : Copy}>
        {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed' : 'Copy as Markdown'}
      </ActionButton>
      <ActionLink href={openInClaude(md)} icon={MessageSquareText} target="_blank" rel="noopener">
        Open in Claude
      </ActionLink>
      <ActionLink href={openInChatGpt(md)} icon={MessageSquareText} target="_blank" rel="noopener">
        Open in ChatGPT
      </ActionLink>
      <span role="status" className="sr-only">
        {state === 'copied' ? 'Markdown copied' : state === 'failed' ? 'Copy failed' : ''}
      </span>
    </ActionRow>
  )
}
