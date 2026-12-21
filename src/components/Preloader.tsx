import { useRef, useState } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { reducedMotion, setScrollLocked } from '../lib/scroll'
import { site } from '../content'
import { Mark } from './Mark'

export function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const num = useRef<HTMLSpanElement>(null)
  const [gone, setGone] = useState(false)

  useGSAP(
    () => {
      setScrollLocked(true)
      window.scrollTo(0, 0)
      const quick = reducedMotion()
      const o = { v: 0 }
      const dur = quick ? 0.2 : 1.5
      gsap
        .timeline({ onComplete: () => setGone(true) })
        .to(o, {
          v: 100,
          duration: dur,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (num.current) num.current.textContent = String(Math.round(o.v)).padStart(3, '0')
          },
        })
        .to('.pre-bar', { scaleX: 1, duration: dur, ease: 'power2.inOut' }, 0)
        .add(() => {
          setScrollLocked(false)
          onDone()
        })
        .to('.pre-inner', { yPercent: -30, opacity: 0, duration: 0.45, ease: 'power2.in' })
        .to(root.current, { yPercent: -100, duration: quick ? 0.2 : 0.9, ease: 'expo.inOut' }, '-=0.2')
    },
    { scope: root },
  )

  if (gone) return null

  return (
    <div ref={root} className="fixed inset-0 z-[100] bg-ink text-bone" role="status" aria-label="Loading">
      <div className="pre-inner flex h-full flex-col justify-between p-4 md:p-8">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 label">
            <Mark className="h-4 w-4 text-lime" />
            {site.name}
          </span>
          <span className="label text-bone/50">Folio ’{site.year.slice(2)}</span>
        </div>
        <div>
          <div className="flex items-end justify-between">
            <span className="label text-bone/50">Warming up the pixels</span>
            <span ref={num} className="display text-[clamp(4rem,16vw,14rem)] text-lime tabular-nums">
              000
            </span>
          </div>
          <div className="mt-4 h-px w-full bg-bone/15">
            <div className="pre-bar h-px w-full origin-left scale-x-0 bg-lime" />
          </div>
        </div>
      </div>
    </div>
  )
}
