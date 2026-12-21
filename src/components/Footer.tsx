import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { site } from '../content'
import { Spark } from './Mark'

const FooterMark = lazy(() => import('../three/FooterMark'))

function MarqueeChunk() {
  return (
    <span className="flex shrink-0 items-center gap-[0.25em] pr-[0.25em]">
      <span className="text-lime">Let’s build</span>
      <Spark className="h-[0.5em] w-[0.5em] text-bone/70" />
      <span>
        something <em className="accent !text-bone">fast</em>
      </span>
      <Spark className="h-[0.5em] w-[0.5em] text-bone/70" />
    </span>
  )
}

export function Footer() {
  const root = useRef<HTMLElement>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '5% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useGSAP(
    () => {
      // endless marquee; scroll speed leans on it
      const loop = gsap.to('.mq-track', { xPercent: -50, duration: 26, ease: 'none', repeat: -1 })
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 5)
          gsap.to(loop, { timeScale: boost, duration: 0.2, overwrite: true })
          gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.2 })
        },
      })
      gsap.from('.ft-card', {
        scale: 0.93,
        borderRadius: 64,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'top 25%', scrub: 0.5 },
      })
      gsap.from('.ft-in', {
        opacity: 0,
        y: 24,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.06,
        scrollTrigger: { trigger: '.ft-card', start: 'top 55%' },
      })
    },
    { scope: root },
  )

  return (
    <footer id="contact" ref={root} className="p-2 pt-[10svh] md:p-4 md:pt-[10svh]">
      <div
        className="ft-card relative flex min-h-[92svh] flex-col justify-between overflow-hidden rounded-[32px]"
        style={{
          background:
            'radial-gradient(90% 70% at 50% 112%, #86c400 0%, #3d5d05 28%, #172007 55%, #0d0f0a 80%), #0d0f0a',
        }}
      >
        <div className="relative z-20 flex items-start justify-between p-5 md:p-8">
          <span className="ft-in text-sm font-medium uppercase tracking-tight">
            {site.name}
            <sup className="text-lime">®</sup>
          </span>
          <span className="ft-in label text-bone/60">(07) Contact</span>
          <span className="ft-in text-sm font-medium uppercase tracking-tight">
            Folio <span className="accent !text-bone">’{site.year.slice(2)}</span>
          </span>
        </div>

        {/* 3D mark */}
        <div className="pointer-events-none absolute inset-0 z-10">
          <Suspense fallback={null}>
            <FooterMark active={inView} />
          </Suspense>
        </div>

        <div className="relative z-20 grid gap-5 px-5 md:flex md:items-start md:justify-between md:px-8">
          <div className="space-y-5">
            {site.email && (
              <div className="ft-in">
                <p className="label text-bone/60">Mail</p>
                <a className="link text-lg font-medium uppercase tracking-tight md:text-xl" href={`mailto:${site.email}`}>
                  {site.email}
                </a>
              </div>
            )}
            {site.phone && (
              <div className="ft-in">
                <p className="label text-bone/60">Phone</p>
                <a className="link text-lg font-medium uppercase tracking-tight md:text-xl" href={`tel:${site.phone.replace(/\s/g, '')}`}>
                  {site.phone}
                </a>
              </div>
            )}
            {site.contacts.map((c) => (
              <div key={c.label} className="ft-in">
                <p className="label text-bone/60">{c.label}</p>
                <a className="link text-lg font-medium uppercase tracking-tight md:text-xl" href={c.href} target="_blank" rel="noreferrer">
                  {c.text}
                </a>
              </div>
            ))}
          </div>
          <div className="space-y-5 md:text-right">
            {site.socials.map((s) => (
              <div key={s.label} className="ft-in">
                <p className="label text-bone/60">{s.label}</p>
                <a className="link text-lg font-medium uppercase tracking-tight md:text-xl" href={s.href} target="_blank" rel="noreferrer">
                  {s.handle}
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-0">
          <p className="ft-in label mb-3 text-center text-bone/50">Poke the letters. Click to detonate.</p>
          <div className="mx-5 h-px bg-bone/20 md:mx-8" />
          <div className="overflow-hidden py-2" aria-hidden>
            <div className="mq-track display flex w-max whitespace-nowrap text-[clamp(4rem,17vw,18rem)] leading-[0.95]">
              <MarqueeChunk />
              <MarqueeChunk />
              <MarqueeChunk />
              <MarqueeChunk />
            </div>
          </div>
          <div className="relative z-20 flex items-center justify-between px-5 pb-24 md:px-8 md:pb-8">
            <span className="label text-bone/70">
              © {site.year} {site.name}
            </span>
            <span className="label hidden text-bone/70 md:block">{site.city ? `Designed & coded in ${site.city}` : 'Designed & vibe coded with Claude'}</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
