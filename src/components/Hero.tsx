import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { scrollToTarget } from '../lib/scroll'
import { site, specs } from '../content'
import { LiquidGlass } from './LiquidGlass'
import { Spark } from './Mark'

const HeroCharacter = lazy(() => import('../three/HeroCharacter'))
const HeroShader = lazy(() => import('../three/HeroShader'))

/**
 * Three hero portraits live side by side. The default is the smooth 3D character; add
 * ?hero=beads to the address for the character built from beads, or ?hero=photo for the photo in beads.
 */
type HeroMode = '3d' | 'beads' | 'photo'
const heroMode = (): HeroMode => {
  const q = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('hero')
  return q === 'beads' || q === 'photo' ? q : '3d'
}

function LiveClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const t = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    ...(site.timeZone ? { timeZone: site.timeZone } : null),
  }).format(now)
  return <span className="tabular-nums">{[site.tzLabel, t].filter(Boolean).join(' ')}</span>
}

function Specs({ className = '' }: { className?: string }) {
  return (
    <div className={className}>
      <p className="spec-row label mb-5 text-bone/50">(Profile)</p>
      <dl>
        {specs.map((s) => (
          <div key={s.k} className="spec-row flex items-baseline justify-between gap-6 border-t border-bone/15 py-3 md:py-[min(1rem,1.7svh)]">
            <dt className="shrink-0 text-[0.82rem] uppercase tracking-tight text-bone/60">{s.k}</dt>
            <dd className="text-right text-[0.95rem] font-medium uppercase leading-tight tracking-tight md:text-base">
              {s.live === 'clock' ? <LiveClock /> : s.v}
            </dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={() => scrollToTarget('#work')}
        className="hero-cta group mt-6 inline-flex items-center gap-3 rounded-full bg-lime py-3 pl-5 pr-4 text-sm font-medium uppercase tracking-tight text-ink"
      >
        See the work
        <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-lime transition-transform duration-500 ease-expo group-hover:translate-x-1 group-hover:-rotate-45">
          →
        </span>
      </button>
    </div>
  )
}

export function Hero({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null)
  const [inView, setInView] = useState(true)
  const [mode] = useState(heroMode)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // scroll choreography: the arch steps aside and the profile sheet writes itself in
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 768px)', () => {
        gsap.set('.hero-specs .spec-row', { opacity: 0, y: 36 })
        gsap.set('.hero-specs .hero-cta', { opacity: 0, y: 20 })
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
          })
          .to('.hero-head', { yPercent: 70, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0)
          .to('.hero-fade', { opacity: 0, y: -24, duration: 0.22, stagger: 0.03 }, 0)
          .to('.hero-rule', { scaleX: 0, duration: 0.35, ease: 'power2.inOut' }, 0)
          .to('.hero-arch', { x: () => -window.innerWidth * 0.23, duration: 0.55, ease: 'power2.inOut' }, 0.05)
          .to('.hero-specs .spec-row', { opacity: 1, y: 0, duration: 0.25, stagger: 0.05, ease: 'power2.out' }, 0.3)
          .to('.hero-specs .hero-cta', { opacity: 1, y: 0, duration: 0.15 }, 0.68)
          .to({}, { duration: 0.12 })
      })
    },
    { scope: root },
  )

  // entrance, once the preloader lifts
  useGSAP(
    () => {
      if (!ready) return
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      if (mode !== 'photo') tl.from('.hero-figure', { yPercent: mode === 'beads' ? 12 : 55, opacity: 0, duration: 1.5 }, 0.45)
      tl
        .fromTo('.hero-arch-clip', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 28px 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 28px 28px)', duration: 1.6 }, 0.1)
        .from('.hero-arch-clip > div', { scale: 1.35, duration: 2 }, 0.1)
        .from('.hero-line > span', { yPercent: 115, duration: 1.3, stagger: 0.1 }, 0.35)
        .from('.hero-in', { opacity: 0, y: 18, duration: 1, stagger: 0.07 }, 0.6)
        .from('.hero-rule-in', { scaleX: 0, duration: 1.4, ease: 'expo.inOut' }, 0.3)
        .from('.hero-chip', { opacity: 0, scale: 0.6, duration: 0.9, ease: 'back.out(1.7)' }, 1.1)
    },
    { scope: root, dependencies: [ready] },
  )

  return (
    <section id="intro" ref={root} className="relative md:h-[230svh]">
      <div className="relative h-[100svh] overflow-clip md:sticky md:top-0">
        {/* top bar */}
        <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between p-4 md:p-8">
          <a href="#intro" className="hero-in hero-fade text-sm font-medium uppercase tracking-tight">
            {site.name}
            <sup className="text-lime">®</sup>
          </a>
          <span className="hero-in hero-fade label hidden text-bone/50 md:block">{site.role}</span>
          <span className="hero-in hero-fade text-sm font-medium uppercase tracking-tight">
            Folio <span className="accent !text-bone">’{site.year.slice(2)}</span>
          </span>
        </header>

        {/* hairline */}
        <div className="hero-rule absolute inset-x-4 top-1/2 z-0 origin-right md:inset-x-8">
          <div className="hero-rule-in h-px origin-left bg-bone/20" />
        </div>

        {/* mid row */}
        <p className="hero-in hero-fade label absolute left-4 top-[32svh] z-20 md:left-8">(Hello)</p>
        <div className="hero-in hero-fade absolute right-4 top-[15.5svh] z-20 flex max-w-[11.5rem] items-start gap-3 md:right-8 md:top-[30svh] md:max-w-[15rem]">
          <Spark className="mt-1 h-5 w-5 shrink-0 animate-[spin_9s_linear_infinite] text-lime" />
          <p className="text-[0.95rem] leading-snug max-md:[text-shadow:0_0_14px_#0a0b08,0_0_5px_#0a0b08] md:text-[1.05rem]">
            I design and build websites people <em className="accent text-[1.15em]">remember</em>, in code, in Webflow, and lately side by side with Claude.
          </p>
        </div>

        {/* arch */}
        <div className="absolute inset-0 z-10 grid place-items-center">
          <div className="hero-arch relative h-[68svh] w-[min(62vw,44svh)] md:w-[min(32vw,46svh)]">
            {mode === 'photo' ? (
              <div
                className="hero-arch-clip absolute inset-0 overflow-hidden rounded-t-full rounded-b-[28px] bg-moss"
                role="img"
                aria-label={`Portrait of ${site.name}`}
              >
                <div className="absolute inset-0">
                  <Suspense fallback={null}>
                    <HeroShader active={inView} go={ready} />
                  </Suspense>
                </div>
              </div>
            ) : (
              <>
                <div className="hero-arch-clip absolute inset-0 overflow-hidden rounded-t-full rounded-b-[28px] bg-moss" aria-hidden="true">
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage:
                        'radial-gradient(62% 36% at 50% 40%, rgba(198,255,61,0.34), rgba(198,255,61,0.08) 60%, transparent 78%), linear-gradient(180deg, #1a270b 0%, #0d1406 100%)',
                    }}
                  />
                </div>
                {/* the character stands in front of the arch and is wider than it: only its base is cut */}
                <div className="pointer-events-none absolute -inset-x-[60%] -top-[40%] bottom-0 overflow-hidden">
                  <div
                    className="hero-figure absolute bottom-0 left-1/2 aspect-[2/3] h-[64.3%] -translate-x-1/2 md:h-[87.1%]"
                    role="img"
                    aria-label={`Illustrated character of ${site.name}, shrugging`}
                  >
                    <Suspense fallback={null}>
                      <HeroCharacter active={inView} go={ready} beads={mode === 'beads'} />
                    </Suspense>
                  </div>
                </div>
              </>
            )}
            <div className="hero-chip absolute -left-12 -top-[5.8svh] md:left-[calc(100%-1.25rem)] md:top-[22%]">
              <LiquidGlass radius={999} strength={18} edge={12} className="flex items-center gap-2.5 px-4 py-2.5">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inset-0 animate-ping rounded-full bg-lime/70" />
                  <span className="relative h-2 w-2 rounded-full bg-lime" />
                </span>
                <span className="label whitespace-nowrap">Open for projects</span>
              </LiquidGlass>
            </div>
          </div>
        </div>

        {/* headline */}
        <h1 className="hero-head display pointer-events-none absolute inset-x-0 bottom-[13svh] z-20 text-center text-[clamp(3rem,14.2vw,19rem)] md:bottom-[11svh]">
          <span className="hero-line block overflow-hidden pb-[0.12em] pt-[0.04em]">
            <span className="block whitespace-nowrap">
              Pixels<span className="accent"> &amp; </span>code
            </span>
          </span>
        </h1>

        {/* profile sheet (desktop: revealed by scroll) */}
        <Specs className="hero-specs absolute right-8 top-1/2 z-20 hidden w-[42vw] max-w-[36rem] -translate-y-1/2 md:block" />
      </div>

      {/* profile sheet (mobile: in flow) */}
      <Specs className="px-4 pb-16 pt-10 md:hidden" />
    </section>
  )
}
