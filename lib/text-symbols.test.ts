import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Symbols such as arrows are plain text by definition, but a phone draws them as colour emoji when the
// page font has no glyph for them. Draw them (SVG or CSS), or follow them with U+FE0E to ask for text.
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)])

test('no symbol can turn into an emoji on a phone', () => {
  const found: string[] = []
  for (const file of ['app', 'components', 'lib', 'hooks', 'public'].flatMap(files)) {
    if (!/\.(tsx?|css|html|js)$/.test(file) || file.endsWith('.test.ts')) continue
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      for (const m of line.matchAll(/\p{Emoji}/gu)) {
        const c = m[0]
        // digits, # and * count as emoji to Unicode but never draw as one on their own
        if (/[0-9#*©®™]/u.test(c) || /\p{Emoji_Presentation}|\p{Emoji_Modifier}/u.test(c)) continue
        // U+FE0E asks for text; U+FE0F is an emoji chosen on purpose
        if (/^([\uFE0E\uFE0F]|\\uFE0E|&#xFE0E;)/.test(line.slice(m.index + c.length))) continue
        found.push(`${file}:${i + 1} ${c}`)
      }
    })
  }
  assert.deepEqual(found, [])
})
