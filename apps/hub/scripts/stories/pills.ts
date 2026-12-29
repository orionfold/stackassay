/**
 * Action pills for the pre-rendered story pages: the same `.lk-pill` class and Lucide icons as the React pages
 * (lab-kit action.tsx), with the icon rendered to static SVG here so the pages read without JavaScript.
 */
import { BookOpen, FileText, MessageSquareText, type LucideIcon } from 'lucide-react'
import { createElement } from 'react'
import { bookName } from '@stackassay/pages/books'
import { renderToStaticMarkup } from 'react-dom/server'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export const iconSvg = (icon: LucideIcon) => renderToStaticMarkup(createElement(icon, { size: 15, strokeWidth: 1.75, 'aria-hidden': true }))

export function pill(href: string, icon: LucideIcon, label: string, external = false): string {
  return `<a class="lk-pill" href="${esc(href)}"${external ? ' target="_blank" rel="noopener"' : ''}>${iconSvg(icon)}${esc(label)}</a>`
}

/** A story's book, Markdown and assistant links, as one row of pills. The book (EPUB and PDF) is on its landing page. */
export function storyActions(book: string | undefined, md: string, claude?: string, chatgpt?: string): string {
  return [
    ...(book ? [pill(book, BookOpen, 'Get the book')] : []),
    pill(md, FileText, 'Markdown'),
    ...(claude ? [pill(claude, MessageSquareText, 'Open in Claude', true)] : []),
    ...(chatgpt ? [pill(chatgpt, MessageSquareText, 'Open in ChatGPT', true)] : []),
  ].join('')
}

/**
 * The book offer under a story's header: the cover, the book's email form (the list's main way in from a story) and a
 * link to the book's page, then the product the story ends in, so a reader who arrives from a post has both next
 * steps on the first screens.
 */
export function storyBook(slug: string, title: string, product?: { href: string; label: string }): string {
  // The page puts the book's email form into the empty div (apps/hub/src/pages.tsx); without script the link stands.
  return `<aside class="story-book" aria-label="The book"><a href="/books/${slug}/" tabindex="-1" aria-hidden="true"><img src="/books/${slug}/cover-3d.png" alt="" width="90" height="100"></a><div><p><strong>Keep the whole assay.</strong> ${esc(bookName(title))} has this story with every figure and table, and the research behind it, as EPUB and PDF, free by email. <a href="/books/${slug}/">See what is inside</a>.${product ? ` The research is built into <a href="${esc(product.href)}">${esc(product.label)}</a>, ready to run on your own work.` : ''}</p><div class="story-book-form" data-book="${slug}" data-title="${esc(bookName(title))}"></div></div></aside>`
}

/**
 * The product a story ends in, under its title: one line on what it does for the reader, a link to its page and that
 * it is free and open source, so a reader who arrives from a post meets it on the first screen of a phone. `data-track` is read by
 * the story page's click listener.
 */
export function storyOffer(slug: string, o: { line: string; href: string; label: string; note: string }): string {
  return `<aside class="story-offer" aria-label="The product"><p>${esc(o.line)}</p><p class="story-offer-act"><a class="story-offer-link" href="${esc(o.href)}" data-track="story-offer-${esc(slug)}">${esc(o.label)}</a><span>${esc(o.note)}</span></p></aside>`
}
