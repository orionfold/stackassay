import { readFileSync, writeFileSync } from 'node:fs'
import { tokensToCss } from './css'

const src = new URL('./lab-kit.tokens.json', import.meta.url)
writeFileSync(new URL('../tokens.css', import.meta.url), tokensToCss(JSON.parse(readFileSync(src, 'utf8'))))
console.log('tokens.css written')
