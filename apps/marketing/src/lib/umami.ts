import { siteConfig } from '@/site.config'

const domain = new URL(siteConfig.domain).hostname
const domains = [domain, `www.${domain}`]
const scriptPath = '/_rn/m.js'

declare global {
  interface Window {
    umami?: {
      track: (
        name: string,
        data: Record<string, string>,
      ) => Promise<void> | void
    }
  }
}

function enabled() {
  return (
    import.meta.env.PROD &&
    typeof window !== 'undefined' &&
    domains.includes(window.location.hostname)
  )
}

// Run after hydration. Umami owns its history and click listeners for the
// lifetime of the document, including StrictMode remounts and SPA navigation.
export function initUmami() {
  if (!enabled() || document.querySelector(`script[src="${scriptPath}"]`))
    return

  const script = document.createElement('script')
  script.defer = true
  script.src = scriptPath
  script.dataset.websiteId =
    import.meta.env.VITE_UMAMI_WEBSITE_ID?.trim() ||
    '753e7e34-edf3-460a-b77d-618728660a40'
  script.dataset.hostUrl = '/_rn'
  script.dataset.domains = domains.join(',')
  script.dataset.excludeSearch = 'true'
  script.dataset.excludeHash = 'true'
  document.head.append(script)
}

// Never let a blocked tracker change the outcome of a successful submission.
export async function trackEvent(
  name: 'form_submit',
  data: { form: 'inquire' | 'diagnostic' },
) {
  if (!enabled()) return
  try {
    await window.umami?.track(name, { form: data.form })
  } catch {
    // Analytics is optional.
  }
}

export function ctaEvent(label: string, location: string) {
  return {
    'data-umami-event': 'cta_click',
    'data-umami-event-label': label,
    'data-umami-event-location': location,
  }
}

export function bookingEvent(location: string) {
  return {
    'data-umami-event': 'booking_click',
    'data-umami-event-location': location,
  }
}

// Links can contain an entire inquiry draft or a private booking token.
export function outboundEvent(
  target: 'phone' | 'email' | 'linkedin' | 'external',
) {
  return {
    'data-umami-event': 'outbound_click',
    'data-umami-event-target': target,
  }
}
