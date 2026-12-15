import { useId, useRef, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'

import { founders } from './about'
import type { ChangeEvent, Dispatch, SetStateAction } from 'react'
import { outboundEvent } from '@/lib/umami'
import { AgendaRow } from '@/components/AgendaRow'
import { BookingBlock } from '@/components/BookingBlock'
import { CtaLink } from '@/components/CtaLink'
import { Eyebrow } from '@/components/Eyebrow'
import { FitLists } from '@/components/FitLists'
import { Reveal } from '@/components/Reveal'
import { leadClass, sectionInner, surfaces } from '@/components/SectionHead'
import { caseStudies } from '@/data/caseStudies'
import { diagnosticFit } from '@/data/fit'
import { seo } from '@/lib/seo'
import { siteConfig } from '@/site.config'

export const Route = createFileRoute('/inquire')({
  head: () =>
    seo({
      title: 'Request a Workflow Diagnostic | RelentNet',
      description:
        'Request a RelentNet Workflow Diagnostic by sharing the operational friction, disconnected tools, and workflow context inside your business.',
      path: '/inquire',
    }),
  component: Contact,
})

const mailtoPrompts = [
  'What feels slow or manual:',
  'Tools we use today:',
  'Best way to reach me:',
]

/** What a visitor has typed into the async note. Blank fields stay prompts. */
export interface NoteAnswers {
  company: string
  slow: string
  tools: string
  reach: string
}

const blankNote: NoteAnswers = { company: '', slow: '', tools: '', reach: '' }

/** Subject, body, the mailto: built from them, and the plain text a visitor
 *  copies when no mail app answers a mailto: link. */
export function buildNote(answers: NoteAnswers = blankNote) {
  const { email } = siteConfig.contact
  const subject = `Inquiry from ${answers.company.trim() || '[your company]'}`
  const body = [answers.slow, answers.tools, answers.reach]
    .map((answer, i) => {
      const text = answer.trim()
      return text ? `${mailtoPrompts[i]}\n${text}` : mailtoPrompts[i]
    })
    .join('\n\n')
  return {
    subject,
    body,
    mailto: `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    text: `To: ${email}\nSubject: ${subject}\n\n${body}`,
  }
}

export const inquiryContent = {
  headline: 'Tell us where it feels slow.',
  body: "Manual, disconnected, hard to see. Even a few sentences is enough, and we'll read it before we reply.",
} as const

export const inquiryNextSteps = [
  'We read your note and reply within one business day.',
  'A short call to confirm the diagnostic is the right first step.',
  'A diagnostic, then a clear build / connect / don’t-build answer.',
] as const

/** The 30-minute call. A row shows its time only when `minutes` is set. */
export const callAgenda: ReadonlyArray<{
  title: string
  detail: string
  minutes?: number
}> = [
  {
    title: 'What feels slow or manual',
    minutes: 15,
    detail: 'Manual, disconnected, hard to see. Tell us where it feels slow.',
  },
  {
    title: 'Tools you use today',
    minutes: 10,
    detail:
      'What the work already runs on, so nothing gets rebuilt that only needs connecting.',
  },
  {
    title: 'Whether the diagnostic is the right first step',
    minutes: 5,
    detail: `If it is, the ${siteConfig.pricing.diagnostic.price} diagnostic ends with a clear build / connect / don’t-build answer. If it is not, we say so.`,
  },
]

/** A sentence from Jason Hall's Cambridge letter, verbatim. The proof band
 *  renders only while the letter still contains it. */
export const inquiryProofQuote =
  'The design process was practically painless for our team.'

const PROOF_SLUG = 'cambridge-building-group'

const mono = 'font-mono text-[11px] tracking-[0.26em] uppercase text-ink-muted'

const fieldClass =
  'block w-full border border-ink-faint bg-inset px-3.5 py-3 text-base text-ink placeholder:text-ink-faint transition-colors focus:border-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-text'

const noteFields: ReadonlyArray<{
  key: keyof NoteAnswers
  label: string
  multiline?: boolean
}> = [
  { key: 'company', label: 'Your company' },
  // The prompts themselves, so each label reads as the line it fills in.
  { key: 'slow', label: mailtoPrompts[0], multiline: true },
  { key: 'tools', label: mailtoPrompts[1] },
  { key: 'reach', label: mailtoPrompts[2] },
]

/** The write-to-us card: the visitor drafts the note here, then sends it
 *  through their mail app or copies it into webmail. Not a <form>: nothing is
 *  posted anywhere, the note leaves only through the visitor's own mail. */
function NoteComposer({
  answers,
  setAnswers,
}: {
  answers: NoteAnswers
  setAnswers: Dispatch<SetStateAction<NoteAnswers>>
}) {
  const uid = useId()
  const { email } = siteConfig.contact
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle')
  const note = buildNote(answers)
  // The text on screen now, so a copy that resolves after an edit is not
  // confirmed as the current note.
  const latest = useRef(note.text)
  latest.current = note.text

  async function copyNote() {
    const text = note.text
    let result: 'copied' | 'failed' = 'copied'
    try {
      // Absent on http:// and in some in-app browsers.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!navigator.clipboard) throw new Error('no clipboard')
      await navigator.clipboard.writeText(text)
    } catch {
      result = 'failed'
    }
    // Report only on the note still on screen; an edit since then reset it.
    if (latest.current === text) setCopy(result)
  }

  return (
    <>
      <div
        data-testid="mailto-preview"
        className="border border-line bg-card p-5 mb-8 max-w-[560px] flex flex-col gap-4"
      >
        <div className="flex flex-col gap-2">
          <p className={mono}>To: {email}</p>
          <p className={`${mono} break-words`} data-testid="note-subject">
            Subject: {note.subject}
          </p>
        </div>
        {noteFields.map(({ key, label, multiline }) => {
          const id = `${uid}-${key}`
          const props = {
            id,
            value: answers[key],
            maxLength: multiline ? 1000 : 120,
            className: fieldClass,
            onChange: (
              e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
            ) => {
              setAnswers((a) => ({ ...a, [key]: e.target.value }))
              setCopy('idle')
            },
          }
          return (
            <div key={key}>
              <label
                htmlFor={id}
                className="mb-1.5 block text-base text-ink-sub"
              >
                {label}
              </label>
              {multiline ? (
                <textarea rows={3} {...props} />
              ) : (
                <input type="text" {...props} />
              )}
            </div>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <CtaLink href={note.mailto} variant="outline" arrow>
          Email us
        </CtaLink>
        <button
          type="button"
          onClick={() => void copyNote()}
          className="chromatic-hover inline-flex items-center py-[17px] px-[30px] text-xs uppercase tracking-[0.15em] border border-line text-ink-sub hover:border-gold hover:text-gold-text transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          {copy === 'copied' ? 'Copied' : 'Copy note'}
        </button>
      </div>
      <p
        aria-live="polite"
        data-testid="note-copy-status"
        className="mt-3 min-h-6 text-base text-ink-muted"
      >
        {copy === 'copied'
          ? 'Note copied. Paste it into a new email to ' + email + '.'
          : copy === 'failed'
            ? `Copying is blocked in this browser. Use Email us, or write to ${email} with your answers.`
            : ''}
      </p>
    </>
  )
}

function Contact() {
  const { phone, phoneFormatted, email, hours } = siteConfig.contact
  // One draft for the page: the booking card's fallback Email us sends the
  // same answers as the write-to-us card.
  const [answers, setAnswers] = useState<NoteAnswers>(blankNote)
  const { mailto } = buildNote(answers)
  const testimonial = caseStudies.find(
    (s) => s.slug === PROOF_SLUG,
  )?.testimonial
  const showProof = testimonial?.paragraphs.some((p) =>
    p.includes(inquiryProofQuote),
  )

  return (
    <div className="relative overflow-x-clip">
      {/* Radial gold glow over the top of the page */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-screen pointer-events-none bg-[radial-gradient(ellipse_760px_420px_at_calc(50%-350px)_60px,rgba(203,171,69,0.06),transparent_65%)]"
      />

      {/* ── Hero: copy + agenda, booking block ── */}
      <section className="relative pt-10 min-[768px]:pt-[112px] pb-[72px] md:pb-[104px] px-5 md:px-12 xl:px-20">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,540px)] gap-y-7 xl:gap-x-20 xl:gap-y-0 xl:grid-rows-[auto_1fr] items-start">
          <div>
            <Eyebrow className="animate-fade-in-up mb-7">
              Start a conversation
            </Eyebrow>
            <h1
              className="animate-fade-in-up font-serif text-[clamp(38px,6vw,72px)] leading-none mb-6 text-balance"
              style={{ animationDelay: '80ms' }}
            >
              Tell us where it{' '}
              <span className="italic text-gold-text">feels slow.</span>
            </h1>
            <p
              className={`animate-fade-in-up ${leadClass} max-w-[640px]`}
              style={{ animationDelay: '160ms' }}
            >
              {inquiryContent.body}
            </p>
          </div>

          {/* Beside the copy on wide screens, between copy and agenda when
              stacked, as in the mobile frame. */}
          <div className="min-w-0 xl:col-start-2 xl:row-start-1 xl:row-span-2">
            <BookingBlock founder={founders[0]} mailto={mailto} />
          </div>

          <div
            className="animate-fade-in-up xl:mt-12"
            style={{ animationDelay: '240ms' }}
          >
            <div className="flex items-baseline justify-between border-b border-gold pb-3">
              <h2 className="font-mono text-[11px] tracking-[0.26em] uppercase text-gold-text">
                What happens on the call
              </h2>
              <span className={mono}>30 minutes</span>
            </div>
            <ol>
              {callAgenda.map((row) => (
                <AgendaRow key={row.title} {...row} />
              ))}
            </ol>
          </div>
        </div>
      </section>

      <FitLists
        goodFit={diagnosticFit.goodFit}
        notFit={diagnosticFit.notFit}
        surface="card"
      />

      {/* ── Write to us ── */}
      <section className={surfaces.page}>
        <div
          className={`${sectionInner} grid grid-cols-1 min-[900px]:grid-cols-2 gap-12 min-[900px]:gap-20`}
        >
          <Reveal>
            <Eyebrow className="mb-5">No call needed</Eyebrow>
            <h2 className="font-serif text-[clamp(34px,4.4vw,56px)] leading-[1.07] mb-5">
              Or write to us
            </h2>
            <p className="text-lg font-light leading-[30px] text-ink-sub mb-8 max-w-[560px]">
              A few sentences is enough. We read every note and reply within one
              business day.
            </p>
            <NoteComposer answers={answers} setAnswers={setAnswers} />
          </Reveal>
          <Reveal delay={100}>
            <p className={`${mono} mb-4`}>Reach us directly</p>
            <p className="font-serif text-[clamp(40px,5vw,64px)] leading-none text-ink-em">
              <a
                {...outboundEvent('phone')}
                href={`tel:${phoneFormatted.replace(/[^+\d]/g, '')}`}
                className="hover:text-gold-text transition-colors"
              >
                {phone}
              </a>
            </p>
            <p className="mt-4 text-lg text-ink-sub">
              <a
                {...outboundEvent('email')}
                href={`mailto:${email}`}
                className="hover:text-gold-text transition-colors"
              >
                {email}
              </a>{' '}
              · {hours}
            </p>
            <p className="mt-3 text-base text-ink-muted">
              In-person available across TN, LA, GA, FL.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── What happens next ── */}
      <section className={surfaces.card}>
        <div className={sectionInner}>
          <Reveal>
            <Eyebrow className="mb-10">What happens next</Eyebrow>
          </Reveal>
          <ol className="grid grid-cols-1 min-[900px]:grid-cols-3 gap-8 min-[900px]:gap-10">
            {inquiryNextSteps.map((text, i) => (
              <li key={text}>
                <Reveal delay={i * 100}>
                  <div className="border-t border-line pt-5">
                    <span className="font-serif italic text-[28px] text-gold-text">
                      {['i.', 'ii.', 'iii.'][i]}
                    </span>
                    <p className="mt-3 text-lg font-light leading-[30px] text-ink-sub">
                      {text}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Proof ── */}
      {showProof && testimonial && (
        <section data-testid="inquire-proof" className={surfaces.tint}>
          <div
            className={`${sectionInner} flex flex-col items-center gap-6 text-center`}
          >
            <Reveal>
              <figure>
                <blockquote className="font-serif italic text-[clamp(28px,3.6vw,48px)] leading-[1.2] text-ink-em text-balance">
                  &ldquo;{inquiryProofQuote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 font-mono text-[11px] tracking-[0.26em] uppercase leading-[1.5] text-gold-text">
                  {testimonial.attribution.name} ·{' '}
                  {testimonial.attribution.role},{' '}
                  {testimonial.attribution.company}
                </figcaption>
              </figure>
            </Reveal>
            <Reveal delay={150}>
              <Link
                to="/clients/$slug"
                params={{ slug: PROOF_SLUG }}
                className="text-lg font-medium text-gold-text hover:underline underline-offset-4"
              >
                Read the Cambridge case study &rarr;
              </Link>
            </Reveal>
          </div>
        </section>
      )}
    </div>
  )
}
