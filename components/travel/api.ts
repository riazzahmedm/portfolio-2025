export class ApiError extends Error {
  constructor(message: string, public status: number, public body: { id?: string } | null) { super(message) }
}

/** One call to our own API; a failure arrives as an ApiError carrying the message the server wrote. */
export async function api<T = unknown>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const form = body instanceof FormData
  const res = await fetch(url, {
    method, cache: 'no-store',
    headers: body && !form ? { 'Content-Type': 'application/json' } : undefined,
    body: form ? (body as FormData) : body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(data?.error ?? 'Something went wrong', res.status, data)
  return data as T
}

/** Today on this device, as YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString('en-CA')
