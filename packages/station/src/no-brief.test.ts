/**
 * A station is bound to the framework's parts and rows, never to one idea brief: nothing a station ships names a
 * brief's address or its title, so a station serves every brief on file and every brief still to come.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { IDEAS } from '../../tracks/src/ideas'

const SRC = fileURLToPath(new URL('.', import.meta.url))
const HOST = fileURLToPath(new URL('../host', import.meta.url))

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const at = join(dir, name)
    if (statSync(at).isDirectory()) return files(at)
    return /\.(tsx?|json|css|html)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [at] : []
  })
}

it('nothing a station ships names an idea brief', () => {
  expect(IDEAS.length).toBeGreaterThan(0)
  const shipped = [...files(SRC), ...files(HOST)]
  expect(shipped.length).toBeGreaterThan(20)
  const named: string[] = []
  for (const at of shipped) {
    const text = readFileSync(at, 'utf8')
    if (/\/ideas\/[a-z0-9]/.test(text)) named.push(`${at}: an /ideas/ address`)
    for (const idea of IDEAS) {
      if (text.includes(idea.slug)) named.push(`${at}: ${idea.slug}`)
      if (text.includes(idea.name)) named.push(`${at}: ${idea.name}`)
    }
  }
  expect(named).toEqual([])
})
