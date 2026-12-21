import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { scrollToTarget, setScrollLocked } from '../lib/scroll'
import { nav, site } from '../content'
import { LiquidGlass } from './LiquidGlass'
import { Mark } from './Mark'

/** Floating liquid-glass dock (bottom centre) + full-screen menu. */
export function Dock() {
  const [open, setOpen] = useState(false)
  const [section, setSection] = useState(nav[0].label)
  const pct = useRef<HTMLSpanElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)

  // which section are we in + how far down the page
  useEffect(() => {
    const triggers = nav.map((n) =>
      ScrollTrigger.create({
        trigger: '#' + n.id,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => self.isActive && setSection(n.label),
      }),
    )
    const total = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        if (pct.current) pct.current.textContent = String(Math.round(self.progress * 100)).padStart(3, '0') + '%'
      },
    })
    return () => {
      triggers.forEach((t) => t.kill())
      total.kill()
    }
  }, [])

  useGSAP(
    () => {
      gsap.set(overlay.current, { clipPath: 'circle(0% at 50% 100%)', visibility: 'hidden' })
      tl.current = gsap
        .timeline({ paused: true })
        .set(overlay.current, { visibility: 'visible' })
        .to(overlay.current, { clipPath: 'circle(150% at 50% 100%)', duration: 1, ease: 'expo.inOut' })
        .from('.menu-link > span', { yPercent: 115, duration: 0.9, ease: 'expo.out', stagger: 0.06 }, 0.35)
        .from('.menu-meta', { opacity: 0, y: 16, duration: 0.6, stagger: 0.05 }, 0.6)
    },
    { scope: overlay },
  )

  useEffect(() => {
    setScrollLocked(open)
    if (open) tl.current?.timeScale(1).play()
    else tl.current?.timeScale(1.6).reverse()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    // let the scroll lock release first
    requestAnimationFrame(() => scrollToTarget('#' + id))
  }

  return (
    <>
      <div
        ref={overlay}
        id="site-menu"
        className="fixed inset-0 z-[60] flex flex-col justify-between bg-ink-2 px-4 pb-28 pt-6 md:px-8"
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between">
          <span className="menu-meta label text-bone/50">{site.name} — Menu</span>
          <span className="menu-meta label text-bone/50">{site.role}</span>
        </div>
        <nav aria-label="Primary" className="flex flex-col items-center">
          {nav.filter((n) => n.menu !== false).map((n, i) => (
            <a
              key={n.id}
              href={'#' + n.id}
              tabIndex={open ? 0 : -1}
              onClick={(e) => {
                e.preventDefault()
                go(n.id)
              }}
              className="menu-link group relative block overflow-hidden display text-[clamp(2.4rem,min(10vw,11svh),8rem)]"
            >
              <span className="block transition-colors duration-300 group-hover:text-lime">
                <sup className="label mr-3 align-top text-bone/40 group-hover:text-lime">0{i + 1}</sup>
                {n.label}
              </span>
            </a>
          ))}
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            className="menu-meta link label"
            href={site.email ? `mailto:${site.email}` : site.contacts[0].href}
            target={site.email ? undefined : '_blank'}
            rel="noreferrer"
            tabIndex={open ? 0 : -1}
          >
            {site.email || `${site.contacts[0].label} ${site.contacts[0].text}`}
          </a>
          <span className="menu-meta label text-bone/50">{[site.city, 'Available worldwide'].filter(Boolean).join(' — ')}</span>
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center md:bottom-6">
        <LiquidGlass radius={999} strength={52} edge={16} className="pointer-events-auto flex items-center gap-1 p-1.5">
          <button
            type="button"
            aria-label="Back to top"
            onClick={() => {
              setOpen(false)
              requestAnimationFrame(() => scrollToTarget(0))
            }}
            className="grid h-11 w-11 place-items-center rounded-full bg-ink/60 text-lime transition-transform duration-500 ease-expo hover:rotate-90"
          >
            <Mark className="h-5 w-5" />
          </button>

          <div className="hidden min-w-[11.5rem] items-center justify-between gap-4 px-4 sm:flex" aria-hidden>
            <span className="label text-bone">{open ? 'Menu' : section}</span>
            <span ref={pct} className="label tabular-nums text-bone/60">
              000%
            </span>
          </div>

          <button
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((v) => !v)}
            className="group flex h-11 items-center gap-2.5 rounded-full bg-lime pl-4 pr-5 text-ink"
          >
            <span className="relative block h-3 w-3" aria-hidden>
              <span
                className={`absolute left-0 top-1/2 h-[1.5px] w-full bg-ink transition-transform duration-500 ease-expo ${open ? 'rotate-45' : '-translate-y-[3px] group-hover:-translate-y-[4px]'}`}
              />
              <span
                className={`absolute left-0 top-1/2 h-[1.5px] w-full bg-ink transition-transform duration-500 ease-expo ${open ? '-rotate-45' : 'translate-y-[3px] group-hover:translate-y-[4px]'}`}
              />
            </span>
            <span className="label font-medium">{open ? 'Close' : 'Menu'}</span>
          </button>
        </LiquidGlass>
      </div>
    </>
  )
}
