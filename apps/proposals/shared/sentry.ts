// Shared by the SPA (@sentry/react) and the server (@sentry/node). No imports,
// so both SDKs' event types satisfy it and Node's type stripping runs it as-is.

// Benign browser noise: ResizeObserver's spec-mandated loop warning, and
// View Transition aborts (viewport resize, hidden tab, superseded by a newer
// navigation). None of them are bugs in our code.
export const ignoreErrors: Array<RegExp> = [
  /ResizeObserver loop/,
  /view ?transition/i,
  /Transition was (?:skipped|aborted)/,
]

// Unlisted proposal links and PDF filenames are the access control, so they
// are as sensitive as passwords. Patterns stop at `"` and `\` so they never
// break out of a JSON string (scrub runs on the serialized event).
const redactions: Array<[RegExp, string]> = [
  [/\/(api\/)?p\/[^"\\\s?#/]+/g, '/$1p/[token]'],
  [/\/files\/[^"\\\s?#/]+/g, '/files/[file]'],
  [/\/api\/webhooks\/[^"\\\s?#]+/g, '/api/webhooks/[redacted]'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]'],
]

interface ScrubbableEvent {
  request?: {
    url?: string
    data?: unknown
    cookies?: unknown
    query_string?: unknown
    headers?: Record<string, string>
  }
}

const keptHeaders = new Set(['user-agent', 'referer'])

/** beforeSend: drop request bodies/cookies/auth headers, mask tokens and emails everywhere. */
export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  const req = event.request
  if (req) {
    delete req.data
    delete req.cookies
    delete req.query_string
    if (req.url) req.url = req.url.split('?')[0]
    if (req.headers) {
      req.headers = Object.fromEntries(
        Object.entries(req.headers).filter(([k]) =>
          keptHeaders.has(k.toLowerCase()),
        ),
      )
    }
  }
  let json = JSON.stringify(event)
  for (const [pattern, mask] of redactions) json = json.replace(pattern, mask)
  return JSON.parse(json) as T
}
