// Puts a photo into the blog's photo storage under an exact name, so the posts that point at that name show it again.
//   node scripts/upload-blog-photo.mjs "IMG_0282.jpg" ~/Pictures/my-photo.heic
//   node scripts/upload-blog-photo.mjs --list          (shows which names the posts expect and which already exist)
// The photo is shrunk to at most 1800 px and saved as JPEG (about 300 KB), like the editor's own uploads. Reads .env.local.
import { readFileSync, existsSync } from 'fs'
import { resolve } from 'path'
import { homedir } from 'os'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'   // used here on your own computer only; never in a request path (it crashes on Vercel)

for (const line of readFileSync(resolve(process.cwd(), '.env.local'), 'utf8').split('\n')) {
  const t = line.trim(); if (!t || t.startsWith('#')) continue
  const i = t.indexOf('='); if (i < 0) continue
  process.env[t.slice(0, i).trim()] ??= t.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')
}
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
const BUCKET = 'blog-images'

if (process.argv[2] === '--list') {
  // every photo the posts point at, and whether it is in the bucket
  const { data: posts, error } = await db.from('blog_posts').select('slug,cover_image,content')
  if (error) { console.error(error.message); process.exit(1) }
  const want = new Map()
  const add = (slug, url) => { const m = url?.match(/\/blog-images\/([^"'\s)?]+)/); if (m) { const name = decodeURIComponent(m[1]); want.set(name, [...(want.get(name) ?? []), slug]) } }
  for (const p of posts) {
    add(p.slug, p.cover_image)
    for (const b of p.content ?? []) { if (b.type === 'image') add(p.slug, b.url); if (b.type === 'html') for (const m of b.content.matchAll(/src="([^"]+)"/g)) add(p.slug, m[1]) }
  }
  const { data: have } = await db.storage.from(BUCKET).list('', { limit: 1000 })
  const present = new Set((have ?? []).map(f => f.name))
  for (const [name, slugs] of want) console.log(`${present.has(name) ? 'ok     ' : 'MISSING'}  ${name}   (${[...new Set(slugs)].join(', ')})`)
  console.log(`\n${[...want.keys()].filter(n => !present.has(n)).length} of ${want.size} photos still missing`)
  process.exit(0)
}

const [name, file] = process.argv.slice(2)
if (!name || !file) { console.error('Usage: node scripts/upload-blog-photo.mjs "<exact name>.jpg" <path to your photo>'); process.exit(1) }
const path = resolve(file.replace(/^~/, homedir()))
if (!existsSync(path)) { console.error('Photo not found: ' + path); process.exit(1) }
const jpeg = await sharp(path).rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
const { error } = await db.storage.from(BUCKET).upload(name, jpeg, { contentType: 'image/jpeg', upsert: true })
if (error) { console.error('Upload failed: ' + error.message); process.exit(1) }
console.log(`Uploaded "${name}" (${Math.round(jpeg.length / 1024)} KB): ${db.storage.from(BUCKET).getPublicUrl(name).data.publicUrl}`)
