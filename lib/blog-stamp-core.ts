// The word on a story's round stamp. Imports nothing, so it runs under node --test.
const GENERAL = /^(travel|adventure|weekend trip|trekking|monsoon)$/i

export function stampPlace(tags: string[]): string {
  return tags.find(t => !GENERAL.test(t.trim())) ?? tags[0] ?? ''
}
