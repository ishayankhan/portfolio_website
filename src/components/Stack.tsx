import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ScrollTrigger, useGSAP } from '../lib/gsap'
import { stack } from '../content'
import type { StackState } from '../three/StackScene'

const StackScene = lazy(() => import('../three/StackScene'))

/** Toolkit: glass pebbles, one per tool, floating over a headline they refract. */
export function Stack() {
  const root = useRef<HTMLElement>(null)
  const state = useRef<StackState>({ enter: 0, progress: 0 })
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '5% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top 85%',
        end: 'top 10%',
        onUpdate: (self) => (state.current.enter = self.progress),
        onLeave: () => (state.current.enter = 1),
      })
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => (state.current.progress = self.progress),
      })
    },
    { scope: root },
  )

  return (
    <section id="stack" ref={root} className="relative h-[170svh]">
      <div className="sticky top-0 h-[100svh] overflow-clip">
        <Suspense fallback={null}>
          <StackScene state={state} active={near} />
        </Suspense>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 md:p-8">
          <p className="label text-bone/50">(04) Toolkit</p>
          <p className="label text-bone/50">{String(stack.length).padStart(2, '0')} tools, one workflow</p>
        </div>
        {/* the visible headline and labels are drawn in WebGL; this is the same content for assistive tech */}
        <div className="sr-only">
          <h2>Tools I think in</h2>
          <ul>
            {stack.map((s) => (
              <li key={s.name}>{s.name}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
