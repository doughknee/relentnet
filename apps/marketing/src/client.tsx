// TanStack Start's default client entry, plus Sentry. Lives here (not in
// __root) so the SDK only ever loads in the browser, never during prerender.
import { StrictMode, startTransition } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { StartClient } from '@tanstack/react-start/client'

import { initClientSentry } from '@/lib/sentry'

const hydrateOptions = initClientSentry()

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <StartClient />
    </StrictMode>,
    hydrateOptions,
  )
})
