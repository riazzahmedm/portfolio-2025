import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeHubData, countAt, withDeadline } from './hub-core.ts'

const post = { slug: 'everest', title: 'Cold Nights, Thin Air', cover_image: 'https://x.supabase.co/a.jpg' }

test('films is null when the count is missing, zero, negative or not a number', () => {
  for (const films of [null, undefined, 0, -3, NaN, Infinity, 1.5]) {
    assert.equal(normalizeHubData({ films: films as number | null | undefined, post }).films, null)
  }
})

test('films keeps a real whole-number count', () => {
  assert.equal(normalizeHubData({ films: 811, post }).films, 811)
})

test('post is null when slug or title is missing or blank', () => {
  assert.equal(normalizeHubData({ films: 1, post: null }).post, null)
  assert.equal(normalizeHubData({ films: 1, post: { slug: '', title: 'T' } }).post, null)
  assert.equal(normalizeHubData({ films: 1, post: { slug: 's', title: '   ' } }).post, null)
  assert.equal(normalizeHubData({ films: 1, post: { slug: null, title: 'T' } }).post, null)
})

test('cover is null for a missing or blank cover_image and kept for a real URL', () => {
  assert.equal(normalizeHubData({ films: 1, post: { ...post, cover_image: null } }).post?.cover, null)
  assert.equal(normalizeHubData({ films: 1, post: { ...post, cover_image: '   ' } }).post?.cover, null)
  assert.equal(normalizeHubData({ films: 1, post }).post?.cover, 'https://x.supabase.co/a.jpg')
})

test('countAt runs from 0 to exactly the total and clamps outside 0..1', () => {
  assert.equal(countAt(811, 0), 0)
  assert.equal(countAt(811, -1), 0)
  assert.equal(countAt(811, 1), 811)
  assert.equal(countAt(811, 2), 811)
})

test('countAt eases out: halfway is already past half the total and still below it', () => {
  const half = countAt(811, 0.5)
  assert.ok(half > 405 && half < 811, `got ${half}`)
})

test('withDeadline returns the value when the promise settles in time', async () => {
  assert.equal(await withDeadline(Promise.resolve(7), 200), 7)
})

test('withDeadline gives up with null when the promise is too slow', async () => {
  const slow = new Promise<number>(resolve => setTimeout(() => resolve(1), 300))
  assert.equal(await withDeadline(slow, 20), null)
})

test('withDeadline turns a rejection into null instead of throwing', async () => {
  assert.equal(await withDeadline(Promise.reject(new Error('db down')), 200), null)
})
