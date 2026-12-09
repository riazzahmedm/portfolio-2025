// One-off restore from a Letterboxd export folder: diary.csv -> logs, watchlist.csv -> watchlist.
//   node --env-file=.env.local scripts/restore-letterboxd.mjs <export-folder> [--limit N] [--watchlist-only] [--diary-only]
// Safe to re-run: a diary row already in logs (same title and watched date) and a watchlist film already queued are skipped.
// Uses the service-role key, so it only runs on your computer. Same rating -> vibe mapping as /api/movies/import.
import { createClient } from '@supabase/supabase-js'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const dir = process.argv[2]
if (!dir) { console.error('Pass the Letterboxd export folder'); process.exit(1) }
const limArg = process.argv.indexOf('--limit')
const LIMIT = limArg > -1 ? Number(process.argv[limArg + 1]) : Infinity
const doDiary = !process.argv.includes('--watchlist-only')
const doWatch = !process.argv.includes('--diary-only')

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) { console.error('Missing env (run with --env-file=.env.local)'); process.exit(1) }
const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })

// ── CSV ──
function splitLine(line) {
  const out = []; let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++ } else q = !q }
    else if (c === ',' && !q) { out.push(cur); cur = '' } else cur += c
  }
  out.push(cur); return out.map(s => s.trim())
}
function parseCsv(file) {
  // Quoted fields may contain newlines (reviews), so join physical lines until quotes balance
  const raw = readFileSync(file, 'utf8').replace(/^﻿/, '').split(/\r?\n/)
  const lines = []; let buf = ''
  for (const l of raw) { buf = buf ? buf + '\n' + l : l; if ((buf.match(/"/g) ?? []).length % 2 === 0) { if (buf.trim()) lines.push(buf); buf = '' } }
  const head = splitLine(lines[0])
  return lines.slice(1).map(l => Object.fromEntries(splitLine(l).map((v, i) => [head[i], v])))
}

// ── TMDB, through the live site's own lookups (TMDB is not reachable from this computer; the site's server can reach it) ──
const SITE = process.env.RESTORE_SITE ?? 'https://riazz.vercel.app'
const sleep = ms => new Promise(r => setTimeout(r, ms))
async function site(p) {
  for (let tries = 0; tries < 5; tries++) {
    try {
      const res = await fetch(`${SITE}${p}`)
      if (res.status === 429) { await sleep(15000); continue }
      if (!res.ok) throw new Error(`site ${res.status}`)
      return res.json()
    } catch (e) { if (tries === 4) throw e; await sleep(3000) }
  }
}
const img = (p, s) => (p ? `https://image.tmdb.org/t/p/${s}${p}` : null)
const cache = new Map()
async function match(name, year) {
  const key = `${name}|${year}`
  if (cache.has(key)) return cache.get(key)
  const res = await site(`/api/tmdb/search?type=movie&q=${encodeURIComponent(name)}`)
  const hit = (Array.isArray(res) ? res : []).find(r => r.release_date?.startsWith(year)) ?? res[0] ?? null
  let meta = {}
  if (hit) {
    const d = await site(`/api/tmdb/details?type=movie&id=${hit.id}`)
    const { people, providers, ...rest } = d ?? {}
    meta = rest
    await sleep(1300) // the lookups allow about 120 requests a minute
  }
  const out = hit && { hit, meta }
  cache.set(key, out); return out
}

function vibe(raw) {
  const n = parseFloat(raw)
  if (isNaN(n)) return null
  if (n >= 5) return 'masterpiece'
  if (n >= 4) return 'loved'
  if (n >= 3.5) return 'solid'
  if (n >= 2.5) return 'fine'
  return 'painful'
}

const missed = []
const bar = (i, n, extra) => process.stdout.write(`\r  ${i}/${n} ${extra}   `)

// ── Diary -> logs ──
if (doDiary) {
  const rows = parseCsv(path.join(dir, 'diary.csv')).filter(r => r.Name && (r['Watched Date'] || r.Date))
  const { data: have } = await db.from('logs').select('title, watched_on').eq('source', 'letterboxd')
  const seen = new Set((have ?? []).map(e => `${e.title}|${e.watched_on}`))
  const todo = rows.filter(r => !seen.has(`${r.Name}|${r['Watched Date'] || r.Date}`)).slice(0, LIMIT)
  console.log(`Diary: ${rows.length} rows, ${todo.length} to import`)
  let ok = 0, err = 0
  for (let i = 0; i < todo.length; i++) {
    const r = todo[i]
    try {
      const m = await match(r.Name, r.Year)
      if (!m) { missed.push(`diary: ${r.Name} (${r.Year})`); continue }
      const year = m.hit.release_date ? new Date(m.hit.release_date).getFullYear() : Number(r.Year) || null
      const { error } = await db.from('logs').insert({
        type: 'movie', source: 'letterboxd', tmdb_id: m.hit.id, title: m.hit.title ?? r.Name,
        poster_url: img(m.hit.poster_path, 'w500'), backdrop_url: img(m.hit.backdrop_path, 'w1280'), year,
        vibe: vibe(r.Rating), review: null, platform: null, favorite_person: null, draws: [],
        watched_on: r['Watched Date'] || r.Date, status: 'watched',
        tags: r.Tags ? r.Tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        rewatch: r.Rewatch?.toLowerCase() === 'yes', ...m.meta,
      })
      if (error) { err++; missed.push(`diary: ${r.Name}: ${error.message}`) } else ok++
    } catch (e) { err++; missed.push(`diary: ${r.Name}: ${e.message}`) }
    bar(i + 1, todo.length, `ok ${ok} err ${err}`)
  }
  console.log(`\nDiary done: ${ok} inserted, ${err} errors`)
}

// ── Watchlist -> watchlist ──
if (doWatch) {
  const rows = parseCsv(path.join(dir, 'watchlist.csv')).filter(r => r.Name).slice(0, LIMIT)
  const { data: have } = await db.from('watchlist').select('tmdb_id')
  const queued = new Set((have ?? []).map(e => e.tmdb_id))
  console.log(`Watchlist: ${rows.length} rows`)
  let ok = 0, err = 0
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    try {
      const m = await match(r.Name, r.Year)
      if (!m) { missed.push(`watchlist: ${r.Name} (${r.Year})`); continue }
      if (queued.has(m.hit.id)) continue
      const { error } = await db.from('watchlist').upsert([{
        tmdb_id: m.hit.id, type: 'movie', title: m.hit.title ?? r.Name,
        poster_url: img(m.hit.poster_path, 'w500'), backdrop_url: img(m.hit.backdrop_path, 'w1280'),
        year: m.hit.release_date ? new Date(m.hit.release_date).getFullYear() : Number(r.Year) || null,
        overview: m.meta.overview ?? null, genres: m.meta.genres ?? [], tmdb_rating: m.meta.tmdb_rating ?? null,
        added_at: r.Date ? new Date(r.Date).toISOString() : undefined,
      }], { onConflict: 'tmdb_id' })
      if (error) { err++; missed.push(`watchlist: ${r.Name}: ${error.message}`) } else { ok++; queued.add(m.hit.id) }
    } catch (e) { err++; missed.push(`watchlist: ${r.Name}: ${e.message}`) }
    bar(i + 1, rows.length, `ok ${ok} err ${err}`)
  }
  console.log(`\nWatchlist done: ${ok} added, ${err} errors`)
}

if (missed.length) {
  const f = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'portfolio-recovery', 'letterboxd-unmatched.txt')
  writeFileSync(f, missed.join('\n') + '\n')
  console.log(`${missed.length} not imported (no TMDB match or an error). List: ${f}`)
}
