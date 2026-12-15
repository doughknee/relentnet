import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

import { bookingEvent, outboundEvent, trackEvent } from '@/lib/umami'
import { siteConfig } from '@/site.config'

/** The hq booking API, docs/booking-api.md. */
interface PageSettings {
  title: string
  intro: string
  lengths: Array<number>
}

interface Confirmation {
  start: string
  minutes: number
  link: string
  manageUrl: string
}

interface ApiError {
  code: string
  message: string
}

/** A message for the visitor, with the ways out that fit it. */
interface Notice {
  message: string
  /** Offer hq's own booking page. */
  page?: boolean
  /** Offer the email address. */
  email?: boolean
}

type Phase = 'idle' | 'loading' | 'ready' | 'notfound' | 'failed'
type Step = 'pick' | 'form' | 'done'

const READ_TIMEOUT_MS = 8000
const WRITE_TIMEOUT_MS = 20000

const locale = 'en-US'

const linkClass = 'hover:text-gold-text transition-colors'
const textLink = 'font-medium text-gold-text hover:underline underline-offset-4'
const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold'
const mono = 'font-mono text-[11px] tracking-[0.26em] uppercase text-ink-muted'
const inputClass = `block w-full border border-line bg-inset px-3.5 py-3 text-base text-ink placeholder:text-ink-faint ${focusRing}`

const phoneHref = () =>
  `tel:${siteConfig.contact.phoneFormatted.replace(/[^+\d]/g, '')}`

function bookingZone(zone?: string) {
  try {
    return (
      new Intl.DateTimeFormat(locale, { timeZone: zone }).resolvedOptions()
        .timeZone || 'UTC'
    )
  } catch {
    // Some embedded browsers supply a zone Intl cannot format.
    return 'UTC'
  }
}

function isTimestamp(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      value,
    ) &&
    Number.isFinite(Date.parse(value))
  )
}

/** Fetch with a deadline: a request that never answers must not leave a
 *  spinner up forever. */
async function request(
  doFetch: typeof fetch,
  url: string,
  init: RequestInit | undefined,
  ms: number,
) {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new Error('timeout'))
    }, ms)
  })
  try {
    return await Promise.race([
      doFetch(url, { ...init, signal: controller.signal }),
      timeout,
    ])
  } finally {
    clearTimeout(timer)
  }
}

async function readError(res: Response): Promise<ApiError | null> {
  try {
    const body = (await res.json()) as { error?: Partial<ApiError> }
    const { code, message } = body.error ?? {}
    return typeof message === 'string' ? { code: code ?? '', message } : null
  } catch {
    return null
  }
}

function isSettings(v: unknown): v is PageSettings {
  const s = v as Partial<PageSettings> | null
  return (
    !!s &&
    typeof s.title === 'string' &&
    typeof s.intro === 'string' &&
    Array.isArray(s.lengths) &&
    s.lengths.length > 0 &&
    s.lengths.every((n) => Number.isSafeInteger(n) && n > 0)
  )
}

function isConfirmation(v: unknown): v is Confirmation {
  const c = v as Partial<Confirmation> | null
  return (
    !!c &&
    isTimestamp(c.start) &&
    typeof c.minutes === 'number' &&
    typeof c.link === 'string' &&
    typeof c.manageUrl === 'string'
  )
}

/** In dev only, `?bookingMock=...` swaps the network for fixtures, because
 *  the live API refuses localhost. `import.meta.env.DEV` is a build-time
 *  constant, so production builds drop the whole branch and the fixtures. */
async function pickFetch(): Promise<typeof fetch> {
  if (import.meta.env.DEV) {
    const flag = new URLSearchParams(window.location.search).get('bookingMock')
    if (flag) return (await import('@/lib/bookingMock')).createMockFetch(flag)
  }
  return (...args) => fetch(...args)
}

function dayKey(iso: string, zone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso))
}

/** Slots grouped by calendar day in `zone`, days in time order. */
export function groupByDay(slots: ReadonlyArray<string>, zone: string) {
  const days = new Map<string, Array<string>>()
  for (const iso of slots) {
    const key = dayKey(iso, zone)
    days.set(key, [...(days.get(key) ?? []), iso])
  }
  return [...days].map(([key, times]) => ({ key, times }))
}

const weekday = (iso: string, zone: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: 'short' }).format(
    new Date(iso),
  )
const dayNumber = (iso: string, zone: string) =>
  new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso))
const clock = (iso: string, zone: string) =>
  new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso))
const longWhen = (iso: string, zone: string) =>
  new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(iso))

function Spinner({ label }: { label: string }) {
  return (
    <p
      role="status"
      className="flex items-center gap-3 py-8 text-base text-ink-sub"
    >
      <span
        aria-hidden="true"
        className="size-4 rounded-full border-2 border-line border-t-gold motion-safe:animate-spin"
      />
      {label}
    </p>
  )
}

function Contact() {
  const { phone, email } = siteConfig.contact
  return (
    <>
      <a {...outboundEvent('phone')} href={phoneHref()} className={linkClass}>
        {phone}
      </a>{' '}
      ·{' '}
      <a
        {...outboundEvent('email')}
        href={`mailto:${email}`}
        className={linkClass}
      >
        {email}
      </a>
    </>
  )
}

/** What shows before the script runs, and for no-JS: a way to book on hq's
 *  own page, and the phone and email. Never an empty box. */
function StaticFallback() {
  return (
    <div data-testid="booking-static">
      <h2 className="font-serif text-[28px] leading-tight">Book a call</h2>
      <p className="mt-4 text-base">
        <a
          {...bookingEvent('static')}
          href={siteConfig.contact.booking.page}
          className={textLink}
        >
          Pick a time on our booking page &rarr;
        </a>
      </p>
      <p className="mt-3 text-base text-ink-muted">
        Or reach us directly: <Contact />
      </p>
    </div>
  )
}

function NoticeLine({ notice }: { notice: Notice }) {
  const { booking, email } = siteConfig.contact
  return (
    <p role="alert" className="mt-4 border border-line bg-card p-3.5 text-base">
      <span className="text-ink">{notice.message}</span>
      {(notice.page || notice.email) && (
        <>
          {' '}
          {notice.page && (
            <a
              {...bookingEvent('notice')}
              href={booking.page}
              className={textLink}
            >
              Book on our booking page
            </a>
          )}
          {notice.page && notice.email && ' or '}
          {notice.email && (
            <a
              {...outboundEvent('email')}
              href={`mailto:${email}`}
              className={textLink}
            >
              email {email}
            </a>
          )}
          .
        </>
      )}
    </p>
  )
}

interface RetryProps {
  message: string
  label: string
  onRetry: () => void
}

/** Only failed reads have a retry. A timed-out booking might still succeed. */
function RetryCalendar({ message, label, onRetry }: RetryProps) {
  return (
    <div
      data-testid="booking-failed"
      className="mt-4 border-t border-line pt-4"
    >
      <p role="alert" className="text-base text-ink">
        {message}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button
          type="button"
          onClick={onRetry}
          className={`min-h-11 px-5 bg-gold text-gold-ink text-xs uppercase tracking-[0.12em] hover:bg-ink-em hover:text-page ${focusRing}`}
        >
          {label}
        </button>
        <a
          {...bookingEvent('error')}
          href={siteConfig.contact.booking.page}
          className={`inline-flex items-center min-h-11 ${textLink}`}
        >
          Open booking page →
        </a>
      </div>
      <p className="mt-2 text-base text-ink-sub">
        Or email{' '}
        <a
          {...outboundEvent('email')}
          href={`mailto:${siteConfig.contact.email}`}
          className={`inline-flex items-center min-h-11 ${textLink}`}
        >
          {siteConfig.contact.email}
        </a>
      </p>
    </div>
  )
}

interface BookingWidgetProps {
  /** Shown instead of the booking UI when hq says the page is off (404). */
  fallback: ReactNode
  /** IANA zone to group and format times in. Defaults to the visitor's. */
  timeZone?: string
}

/**
 * Native booking on hq's API. Everything is fetched in the visitor's browser
 * after hydration; the prerendered markup is the static link-and-contact
 * fallback, which is also what a failed or stalled load shows.
 */
export function BookingWidget({ fallback, timeZone }: BookingWidgetProps) {
  const { api, handle } = siteConfig.contact.booking
  const base = `${api}/${handle}`
  const zone = bookingZone(timeZone)
  const uid = useId()

  const [phase, setPhase] = useState<Phase>('idle')
  const [attempt, setAttempt] = useState(0)
  const [slotErrors, setSlotErrors] = useState<
    Record<number, string | undefined>
  >({})
  const [failure, setFailure] = useState<string | undefined>()
  const [settings, setSettings] = useState<PageSettings | null>(null)
  const [length, setLength] = useState<number | null>(null)
  // One request per length, kept for the life of the component.
  const [slotsByLength, setSlotsByLength] = useState<
    Record<number, Array<string>>
  >({})
  const requested = useRef(new Set<number>())
  const fetcher = useRef<Promise<typeof fetch> | null>(null)
  const alive = useRef(true)

  const [day, setDay] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('pick')
  const [pickNotice, setPickNotice] = useState<Notice | null>(null)
  const [formNotice, setFormNotice] = useState<Notice | null>(null)
  const [isPosting, setIsPosting] = useState(false)
  const [booked, setBooked] = useState<Confirmation | null>(null)
  const [bookedEmail, setBookedEmail] = useState('')

  const retryHeading = useRef<HTMLHeadingElement>(null)
  const retrying = useRef(false)
  // Restore the keyboard position after a retry replaces its button.
  // Leave focus alone if the visitor moved on while the request ran.
  const waitingForTimes =
    length !== null && !(length in slotsByLength) && !slotErrors[length]
  useEffect(() => {
    if (
      !retrying.current ||
      phase === 'loading' ||
      (phase === 'ready' && waitingForTimes)
    )
      return
    retrying.current = false
    if (document.activeElement === document.body) retryHeading.current?.focus()
  }, [phase, waitingForTimes])

  const formHeading = useRef<HTMLHeadingElement>(null)
  const doneHeading = useRef<HTMLHeadingElement>(null)
  const timesGroup = useRef<HTMLDivElement>(null)
  /** Set by Change time, so focus goes back to the picked time. */
  const returning = useRef(false)

  const getFetch = () => (fetcher.current ??= pickFetch())

  const isAlive = () => alive.current

  function fail(message?: string) {
    if (!isAlive()) return
    setFailure(message)
    setPhase('failed')
  }

  /** Load one length's slots. `force` is the refetch after a 409. */
  async function loadSlots(len: number, force = false) {
    if (!force && requested.current.has(len)) return
    requested.current.add(len)
    function unavailable(message?: string) {
      if (!isAlive()) return
      requested.current.delete(len)
      setSlotErrors((prev) => ({
        ...prev,
        [len]: message || 'We could not load these times.',
      }))
    }
    setSlotErrors((prev) => ({ ...prev, [len]: undefined }))
    try {
      const res = await request(
        await getFetch(),
        `${base}/slots?length=${len}`,
        undefined,
        READ_TIMEOUT_MS,
      )
      if (!alive.current) return
      if (res.status === 404) return setPhase('notfound')
      if (!res.ok) return unavailable((await readError(res))?.message)
      const body = (await res.json()) as { slots?: unknown }
      if (!Array.isArray(body.slots) || !body.slots.every(isTimestamp)) {
        throw new Error('bad slots')
      }
      if (isAlive()) {
        setSlotsByLength((prev) => ({
          ...prev,
          [len]: body.slots as Array<string>,
        }))
      }
    } catch {
      unavailable()
    }
  }

  useEffect(() => {
    alive.current = true
    setPhase('loading')
    let cancelled = false
    const isCancelled = () => cancelled
    void (async () => {
      try {
        const res = await request(
          await getFetch(),
          base,
          undefined,
          READ_TIMEOUT_MS,
        )
        if (isCancelled()) return
        if (res.status === 404) return setPhase('notfound')
        if (!res.ok) return fail((await readError(res))?.message)
        const body: unknown = await res.json()
        if (!isSettings(body)) throw new Error('bad settings')
        if (isCancelled()) return
        setSettings(body)
        setLength(body.lengths[0])
        void loadSlots(body.lengths[0])
      } catch {
        if (!isCancelled()) fail()
      }
    })()
    return () => {
      cancelled = true
      alive.current = false
    }
    // Runs on mount and explicit settings retries; loadSlots and getFetch only read refs and `base`.
  }, [attempt])

  // The spinner shows until settings and the first slots are both in.
  const firstSlots = length === null ? undefined : slotsByLength[length]
  useEffect(() => {
    if (
      phase === 'loading' &&
      settings &&
      length !== null &&
      (firstSlots || slotErrors[length])
    )
      setPhase('ready')
  }, [phase, settings, firstSlots, length, slotErrors])

  useEffect(() => {
    if (step === 'form') formHeading.current?.focus()
    if (step === 'done') doneHeading.current?.focus()
    if (step === 'pick' && returning.current) {
      returning.current = false
      const group = timesGroup.current
      ;(
        group?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
        group?.querySelector<HTMLElement>('button')
      )?.focus()
    }
  }, [step])

  function chooseLength(len: number) {
    setLength(len)
    setDay(null)
    setPickNotice(null)
    void loadSlots(len)
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isPosting || !picked || length === null) return
    const data = new FormData(e.currentTarget)
    const field = (name: string) => {
      const v = data.get(name)
      return typeof v === 'string' ? v : ''
    }
    const email = field('email').trim()
    setIsPosting(true)
    setFormNotice(null)
    try {
      const res = await request(
        await getFetch(),
        base,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            start: picked,
            length,
            name: field('name').trim(),
            email,
            about: field('about').trim(),
            timeZone: zone,
            website: field('website'),
          }),
        },
        WRITE_TIMEOUT_MS,
      )
      if (!alive.current) return
      if (res.status === 201) {
        const body: unknown = await res.json()
        if (!isConfirmation(body)) throw new Error('bad confirmation')
        setBooked(body)
        setBookedEmail(email)
        setStep('done')
        void trackEvent('form_submit', { form: 'inquire' })
        return
      }
      const err = await readError(res)
      if (res.status === 404) return setPhase('notfound')
      if (!err) throw new Error('unreadable error')
      if (res.status === 409 && err.code === 'taken') {
        setPickNotice({ message: err.message })
        setPicked(null)
        setStep('pick')
        // Do not offer the taken time while the replacement list is pending.
        setSlotsByLength((prev) => {
          const fresh = { ...prev }
          delete fresh[length]
          return fresh
        })
        void loadSlots(length, true)
        return
      }
      setFormNotice({ message: err.message, email: res.status === 503 })
    } catch {
      if (alive.current) {
        setFormNotice({
          message:
            'We could not reach the calendar. If no invite arrives by email, your time was not booked.',
          page: true,
          email: true,
        })
      }
    } finally {
      if (alive.current) setIsPosting(false)
    }
  }

  if (phase === 'idle') return <StaticFallback />
  if (phase === 'notfound') return <>{fallback}</>
  if (phase === 'failed') {
    return (
      <div>
        <h2
          ref={retryHeading}
          tabIndex={-1}
          className="scroll-mt-24 font-serif text-[28px] leading-tight"
        >
          Book a call
        </h2>
        <RetryCalendar
          message={failure || 'We could not load the calendar.'}
          label="Retry calendar"
          onRetry={() => {
            retrying.current = true
            setPhase('loading')
            setAttempt((n) => n + 1)
          }}
        />
      </div>
    )
  }
  if (phase === 'loading' || !settings || length === null) {
    return <Spinner label="Loading available times" />
  }

  const slotError = slotErrors[length]
  const days = groupByDay(slotsByLength[length] ?? [], zone)
  const activeDay = days.find((d) => d.key === day) ?? days.at(0)

  const pickedLabel = picked && `${longWhen(picked, zone)} · ${length} minutes`

  // One polite region, first child of both step roots (each a div), so React
  // keeps the same node across pick, form and done and a screen reader hears
  // every change, not only the moved focus.
  const stepAnnouncer = (
    <p aria-live="polite" data-testid="booking-step" className="sr-only">
      {step === 'done' && booked
        ? `Call booked. Invite sent to ${bookedEmail}.`
        : step === 'form' && pickedLabel
          ? `Selected ${pickedLabel}. Enter your details.`
          : step === 'pick' && picked
            ? 'Pick another time.'
            : ''}
    </p>
  )

  if (step === 'done' && booked) {
    return (
      <div data-testid="booking-confirmation">
        {stepAnnouncer}
        <h2
          ref={doneHeading}
          tabIndex={-1}
          className="font-serif text-[28px] leading-tight outline-none"
        >
          You&rsquo;re booked
        </h2>
        <p className="mt-4 text-lg text-ink-em">
          {longWhen(booked.start, zone)}
        </p>
        <p className={`mt-1 ${mono}`}>{booked.minutes} minutes</p>
        <p className="mt-5 text-base text-ink-sub">
          An invite is on its way to {bookedEmail}.
        </p>
        <div className="mt-6 flex flex-col gap-3 min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-6">
          <a
            {...outboundEvent('external')}
            href={booked.link}
            className={`chromatic-hover inline-flex justify-center bg-gold border border-gold px-[30px] py-[17px] text-xs uppercase tracking-[0.15em] font-medium text-gold-ink hover:bg-transparent hover:text-gold-text transition-all duration-300 ${focusRing}`}
          >
            Join the call
          </a>
          <a
            {...outboundEvent('external')}
            href={booked.manageUrl}
            className={textLink}
          >
            Change or cancel
          </a>
        </div>
      </div>
    )
  }

  return (
    <div data-testid="booking-live">
      {stepAnnouncer}
      <h2
        ref={retryHeading}
        tabIndex={-1}
        className="scroll-mt-24 font-serif text-[28px] leading-tight"
      >
        {settings.title}
      </h2>
      <p className="mt-3 text-base font-light leading-6 text-ink-sub">
        {settings.intro}
      </p>

      {step === 'form' && picked ? (
        <form onSubmit={onSubmit} className="mt-6 border-t border-line pt-6">
          <h3
            ref={formHeading}
            tabIndex={-1}
            className="text-lg font-medium text-ink-em outline-none"
          >
            Your details
          </h3>
          <p className={`mt-2 ${mono}`}>{pickedLabel}</p>
          <button
            type="button"
            // A booking in flight can still land: no changing time under it.
            disabled={isPosting}
            onClick={() => {
              returning.current = true
              setStep('pick')
              setFormNotice(null)
            }}
            className={`mt-1 inline-flex min-h-[44px] items-center text-base text-gold-text hover:underline underline-offset-4 disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
          >
            Change time
          </button>
          <div className="mt-5 flex flex-col gap-4">
            <div>
              <label
                htmlFor={`${uid}-name`}
                className="mb-1.5 block text-base text-ink-sub"
              >
                Name
              </label>
              <input
                id={`${uid}-name`}
                name="name"
                type="text"
                required
                maxLength={80}
                autoComplete="name"
                className={inputClass}
              />
            </div>
            <div>
              <label
                htmlFor={`${uid}-email`}
                className="mb-1.5 block text-base text-ink-sub"
              >
                Email
              </label>
              <input
                id={`${uid}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                className={inputClass}
              />
            </div>
            <div>
              <label
                htmlFor={`${uid}-about`}
                className="mb-1.5 block text-base text-ink-sub"
              >
                What is the call about?{' '}
                <span className="text-ink-muted">(optional)</span>
              </label>
              <textarea
                id={`${uid}-about`}
                name="about"
                rows={4}
                maxLength={1000}
                className={inputClass}
              />
            </div>
            {/* Honeypot: people never see or fill it; bots do. */}
            <div
              aria-hidden="true"
              className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"
            >
              <label htmlFor={`${uid}-website`}>Website</label>
              <input
                id={`${uid}-website`}
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                defaultValue=""
              />
            </div>
          </div>
          {formNotice && <NoticeLine notice={formNotice} />}
          <button
            type="submit"
            {...bookingEvent('submit')}
            disabled={isPosting}
            className={`chromatic-hover mt-5 flex w-full justify-center bg-gold border border-gold px-5 py-[17px] text-xs uppercase tracking-[0.15em] font-medium text-gold-ink transition-all duration-300 hover:bg-transparent hover:text-gold-text disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
          >
            {isPosting ? 'Booking…' : 'Book this time'}
          </button>
        </form>
      ) : (
        <div className="mt-4 border-t border-line pt-4">
          {settings.lengths.length > 1 && (
            <div
              role="group"
              aria-label="Call length"
              className="mb-3 flex flex-wrap gap-2"
            >
              {settings.lengths.map((len) => (
                <button
                  key={len}
                  type="button"
                  aria-pressed={len === length}
                  onClick={() => chooseLength(len)}
                  className={`min-h-[44px] px-4 py-2 font-mono text-[11px] tracking-[0.2em] uppercase border transition-colors ${focusRing} ${
                    len === length
                      ? 'bg-gold border-gold text-gold-ink'
                      : 'border-line text-ink-sub hover:border-gold'
                  }`}
                >
                  {len} min
                </button>
              ))}
            </div>
          )}

          {pickNotice && (
            <div className="mb-4">
              <NoticeLine notice={pickNotice} />
            </div>
          )}

          {slotError ? (
            <RetryCalendar
              message={slotError}
              label="Retry times"
              onRetry={() => {
                retrying.current = true
                void loadSlots(length)
              }}
            />
          ) : !(length in slotsByLength) ? (
            <Spinner label="Loading available times" />
          ) : days.length === 0 ? (
            <p className="py-4 text-base text-ink-sub">
              No times are open in the next three weeks.{' '}
              <a
                {...bookingEvent('no-slots')}
                href={siteConfig.contact.booking.page}
                className={textLink}
              >
                Check our booking page
              </a>{' '}
              or <Contact />.
            </p>
          ) : (
            <>
              <p className="mb-3 text-sm text-ink-sub">Times shown in {zone}</p>
              <div
                role="group"
                aria-label="Pick a day"
                className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2"
              >
                {days.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    aria-pressed={d.key === activeDay?.key}
                    onClick={() => {
                      setDay(d.key)
                      setPickNotice(null)
                    }}
                    className={`shrink-0 min-h-[44px] min-w-[72px] border px-3 py-2.5 text-center transition-colors ${focusRing} ${
                      d.key === activeDay?.key
                        ? 'bg-gold border-gold text-gold-ink'
                        : 'border-line text-ink hover:border-gold'
                    }`}
                  >
                    <span className="block font-mono text-[10px] tracking-[0.2em] uppercase">
                      {weekday(d.times[0], zone)}
                    </span>
                    <span className="mt-0.5 block text-base">
                      {dayNumber(d.times[0], zone)}
                    </span>
                  </button>
                ))}
              </div>

              {activeDay && (
                <div
                  ref={timesGroup}
                  role="group"
                  aria-label={`Times on ${dayNumber(activeDay.times[0], zone)}`}
                  className="mt-4 grid max-h-[272px] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4"
                >
                  {activeDay.times.map((iso) => (
                    <button
                      key={iso}
                      {...bookingEvent('time-slot')}
                      type="button"
                      aria-pressed={iso === picked}
                      onClick={() => {
                        setPicked(iso)
                        setPickNotice(null)
                        setStep('form')
                      }}
                      className={`min-h-[44px] border px-2 py-3 text-base transition-colors ${focusRing} ${
                        iso === picked
                          ? 'bg-gold border-gold text-gold-ink'
                          : 'border-line text-ink hover:border-gold'
                      }`}
                    >
                      {clock(iso, zone)}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
