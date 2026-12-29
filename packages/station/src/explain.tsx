import { createContext, useContext, type HTMLAttributes, type ReactNode } from 'react'

/**
 * A form's rows and the Guide. A row keeps its label, its control and at most one short line; what the setting means,
 * what it changes and where it lives in the file is said by the Guide, the one beside Ask, for the row the pointer or
 * the keyboard is on. The page that draws the Guide provides `ExplainTo`. Where there is none (a page with no Ask and
 * Guide layer), each row carries the same words under "About this".
 */

/** What the Guide says of one row. */
export interface Explained {
  title: string
  body: ReactNode
}

/** Hands the row in view to the Guide. */
export const ExplainTo = createContext<((e: Explained) => void) | null>(null)

const BODY = 'space-y-2 text-[14.5px] leading-snug text-ink-2 [&_b]:font-semibold [&_b]:text-ink [&_code]:font-mono [&_code]:text-[13.5px] [&_code]:text-ink [&_ul]:space-y-1.5'

/** A row's words as the Guide draws them. */
export function ExplainBody({ children }: { children: ReactNode }) {
  return <div className={BODY}>{children}</div>
}

/** One row of the form: `title` names it in the Guide, `more` is what the Guide says of it. */
export function Explain({ title, more, children, ...rest }: { title: string; more: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  const show = useContext(ExplainTo)
  const on = show ? () => show({ title, body: more }) : undefined
  return (
    <div {...rest} onPointerEnter={on} onFocusCapture={on}>
      {children}
      {/* With a Guide, the words stay in the page for a screen reader and a page read with no script. */}
      {show && <div className="sr-only">{more}</div>}
      {!show && (
        <details className="col-span-full mt-1 text-[14px]">
          <summary className="cursor-pointer text-ink-3 hover:text-ink-2">About this</summary>
          <div className="mt-1.5">
            <ExplainBody>{more}</ExplainBody>
          </div>
        </details>
      )}
    </div>
  )
}
