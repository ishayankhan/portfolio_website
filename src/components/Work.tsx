import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../lib/gsap'
import { projects } from '../content'
import { LiquidGlass } from './LiquidGlass'
import type { CarouselState } from '../three/WorkScene'

const WorkScene = lazy(() => import('../three/WorkScene'))

export function Work() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const lens = useRef<HTMLDivElement>(null)
  const state = useRef<CarouselState>({ progress: 0, enter: 0, velocity: 0 })
  const [active, setActive] = useState(0)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = track.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '10% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useGSAP(
    () => {
      // scroll position drives the ring
      ScrollTrigger.create({
        trigger: track.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          state.current.progress = self.progress
          state.current.velocity = self.getVelocity()
        },
      })
      ScrollTrigger.create({
        trigger: track.current,
        start: 'top bottom',
        end: 'top top',
        onUpdate: (self) => (state.current.enter = self.progress),
        onLeave: () => (state.current.enter = 1),
      })
      const settle = () => {
        state.current.velocity *= 0.85
      }
      gsap.ticker.add(settle)

      // giant title
      document.fonts.ready.then(() => {
        if (!root.current) return
        const split = SplitText.create('.work-title', { type: 'chars', mask: 'chars' })
        gsap.from(split.chars, {
          yPercent: 110,
          duration: 1.2,
          ease: 'expo.out',
          stagger: 0.035,
          scrollTrigger: { trigger: '.work-title', start: 'top 88%' },
        })
      })

      // glass lens follows the pointer across the stage
      const l = lens.current
      const s = stage.current
      if (l && s && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const x = gsap.quickTo(l, 'x', { duration: 0.5, ease: 'power3' })
        const y = gsap.quickTo(l, 'y', { duration: 0.5, ease: 'power3' })
        const move = (e: PointerEvent) => {
          const r = s.getBoundingClientRect()
          x(e.clientX - r.left)
          y(e.clientY - r.top)
        }
        const show = () => gsap.to(l, { scale: 1, opacity: 1, duration: 0.5, ease: 'expo.out' })
        const hide = () => gsap.to(l, { scale: 0.4, opacity: 0, duration: 0.4 })
        s.addEventListener('pointermove', move)
        s.addEventListener('pointerenter', show)
        s.addEventListener('pointerleave', hide)
        return () => {
          gsap.ticker.remove(settle)
          s.removeEventListener('pointermove', move)
          s.removeEventListener('pointerenter', show)
          s.removeEventListener('pointerleave', hide)
        }
      }
      return () => gsap.ticker.remove(settle)
    },
    { scope: root },
  )

  const p = projects[active]

  return (
    <section id="work" ref={root}>
      <div className="px-4 pt-[10svh] md:px-8">
        <div className="flex items-end justify-between">
          <p className="label text-bone/50">(06) Selected work</p>
          <p className="label text-bone/50">
            {String(projects.length).padStart(2, '0')} live builds
          </p>
        </div>
        <h2 className="work-title display mt-4 whitespace-nowrap text-center text-[clamp(4rem,21vw,30rem)] leading-[0.8]">
          Shipped
        </h2>
      </div>

      <div ref={track} className="relative mt-[2svh]" style={{ height: `${projects.length * 80}svh` }}>
        <div ref={stage} className="sticky top-0 h-[100svh] overflow-clip">
          <Suspense fallback={null}>
            <WorkScene state={state} active={near} onActive={setActive} />
          </Suspense>

          {/* title */}
          <div className="pointer-events-none absolute inset-x-0 top-[6svh] text-center">
            <div className="display relative mx-auto h-[1em] overflow-hidden text-[clamp(1.9rem,5vw,4.2rem)] leading-none" aria-live="polite">
              {projects.map((it, i) => (
                <h3
                  key={it.title}
                  aria-hidden={i !== active}
                  className="absolute inset-0 transition-transform duration-700 ease-expo will-change-transform"
                  style={{ transform: `translateY(${(i - active) * 105}%)` }}
                >
                  {it.title}
                </h3>
              ))}
            </div>
            <p className="label mt-2 text-bone/60">{p.kind}</p>
            <a
              href={p.href}
              target="_blank"
              rel="noreferrer"
              className="link label pointer-events-auto mt-2 text-lime"
            >
              Visit live site ↗
            </a>
          </div>

          {/* counter */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[14svh] flex justify-center">
            <LiquidGlass radius={999} strength={44} edge={12} className="flex items-center gap-3 px-4 py-2">
              <span className="label tabular-nums">
                {String(active + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
              </span>
              <span className="flex gap-1" aria-hidden>
                {projects.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1 rounded-full transition-all duration-500 ease-expo ${i === active ? 'w-5 bg-lime' : 'w-1 bg-bone/40'}`}
                  />
                ))}
              </span>
            </LiquidGlass>
          </div>

          {/* glass lens */}
          <div ref={lens} aria-hidden className="pointer-events-none absolute left-0 top-0 z-10 -ml-14 -mt-14 scale-50 opacity-0">
            <LiquidGlass radius={999} strength={70} edge={26} className="flex h-28 w-28 items-end justify-center pb-4">
              <span className="label text-[0.6rem]">Scroll</span>
            </LiquidGlass>
          </div>
        </div>
      </div>

      {/* same list for assistive tech / no-WebGL */}
      <ul className="sr-only">
        {projects.map((it) => (
          <li key={it.title}>
            <a href={it.href}>
              {it.title}, {it.kind}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
