// Sentry noise filter + scrubber, shared by the proposals SPA, the proposals
// server, and the marketing site (one copy of the privacy rules). No imports,
// so both SDKs' event types satisfy it and Node's type stripping runs it as-is.

// Benign browser noise: ResizeObserver's spec-mandated loop warning, and
// View Transition aborts (viewport resize, hidden tab, superseded by a newer
// navigation). Kept narrow so a missing API (`startViewTransition is not a
// function`) still reports.
export const ignoreErrors: Array<RegExp> = [
  /ResizeObserver loop/,
  /Transition was (?:skipped|aborted)/,
  /Skipp(?:ing|ed) view ?transition/i,
  /view transition aborted by (?:a )?new view transition/i,
]

// Unlisted proposal links and PDF filenames are the access control, so they
// are as sensitive as passwords.
const redactions: Array<[RegExp, string]> = [
  // Query strings and fragments of absolute URLs can carry anything.
  [/(https?:\/\/[^\s?#"'<>]*)[?#][^\s"'<>]*/g, '$1'],
  [/\/(api\/)?p\/[^\s?#/"'<>]+/g, '/$1p/[token]'],
  [/\b[a-f0-9]{16}\.pdf\b/g, '[file].pdf'],
  [/\/api\/webhooks\/[^\s?#"'<>]+/g, '/api/webhooks/[redacted]'],
  [/[A-Za-z0-9._%+-]+(?:@|%40)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]'],
]

// Fields with these names are dropped wherever they sit (request, breadcrumb
// data, captured console arguments, extra). `token` covers a logged Proposal.
const sensitiveKey =
  /^(?:authorization|cookies?|set-cookie|password|token|secret|body|arguments|query_string)$/i
// Relative URLs (breadcrumb data.url, navigation from/to) lose their query too.
const urlKey = /^(?:url|from|to|referer)$/i

function scrub(value: unknown, key = ''): unknown {
  if (typeof value === 'string') {
    let s = urlKey.test(key) ? value.replace(/[?#].*$/s, '') : value
    for (const [pattern, mask] of redactions) s = s.replace(pattern, mask)
    return s
  }
  if (Array.isArray(value)) return value.map((v) => scrub(v))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k]) => !sensitiveKey.test(k))
        .map(([k, v]) => [k, scrub(v, k)]),
    )
  }
  return value
}

interface ScrubbableEvent {
  request?: { data?: unknown; headers?: Record<string, string> }
}

const keptHeaders = new Set(['user-agent', 'referer'])

/** beforeSend: drop bodies/cookies/auth, mask tokens, PDF names and emails everywhere. */
export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  const req = event.request
  if (req) {
    delete req.data
    if (req.headers) {
      req.headers = Object.fromEntries(
        Object.entries(req.headers).filter(([k]) =>
          keptHeaders.has(k.toLowerCase()),
        ),
      )
    }
  }
  return scrub(event) as T
}
