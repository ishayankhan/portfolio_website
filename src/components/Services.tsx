import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { services } from '../content'

export function Services() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      gsap.utils.toArray<HTMLElement>('.svc-row').forEach((row) => {
        gsap
          .timeline({ scrollTrigger: { trigger: row, start: 'top 90%' } })
          .from(row.querySelector('.svc-rule'), { scaleX: 0, duration: 1.3, ease: 'expo.inOut' })
          .from(row.querySelectorAll('.svc-in'), { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.06 }, 0.15)
      })
    },
    { scope: root },
  )

  return (
    <section id="services" ref={root} className="px-4 pb-[12svh] md:px-8">
      <div className="mb-10 flex items-end justify-between">
        <p className="label text-bone/50">(03) Services</p>
        <p className="label text-bone/50">What I do, start to ship</p>
      </div>

      <ul>
        {services.map((s, i) => (
          <li key={s.title} className="svc-row group relative" data-cursor>
            <div className="svc-rule absolute inset-x-0 top-0 h-px origin-left bg-bone/20" />
            {/* lime wipe on hover */}
            <div className="absolute inset-0 origin-bottom scale-y-0 bg-lime transition-transform duration-700 ease-expo group-hover:scale-y-100" />
            <div className="relative grid grid-cols-12 items-start gap-x-4 gap-y-3 py-6 transition-colors duration-500 group-hover:text-ink md:items-center md:px-4 md:py-8">
              <span className="col-span-2 overflow-hidden md:col-span-1">
                <span className="svc-in label block text-bone/50 transition-colors duration-500 group-hover:text-ink/60">0{i + 1}</span>
              </span>
              <h3 className="display col-span-10 overflow-hidden text-[clamp(2rem,6.4vw,6.5rem)] md:col-span-6">
                <span className="svc-in block pb-[0.08em] transition-transform duration-700 ease-expo group-hover:translate-x-3">{s.title}</span>
              </h3>
              <div className="col-span-10 col-start-3 md:col-span-5 md:col-start-8">
                <p className="overflow-hidden">
                  <span className="svc-in block max-w-[30rem] text-[0.98rem] leading-snug text-bone/75 transition-colors duration-500 group-hover:text-ink/85">
                    {s.body}
                  </span>
                </p>
                <p className="mt-3 flex flex-wrap gap-1.5 overflow-hidden">
                  {s.tags.map((t) => (
                    <span
                      key={t}
                      className="svc-in label rounded-full border border-bone/25 px-2.5 py-1 transition-colors duration-500 group-hover:border-ink/40"
                    >
                      {t}
                    </span>
                  ))}
                </p>
              </div>
            </div>
          </li>
        ))}
        <li className="h-px bg-bone/20" aria-hidden />
      </ul>
    </section>
  )
}
