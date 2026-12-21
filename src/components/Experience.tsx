import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { experience, site } from '../content'

export function Experience() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      gsap.utils.toArray<HTMLElement>('.xp-row').forEach((row) => {
        gsap
          .timeline({ scrollTrigger: { trigger: row, start: 'top 90%' } })
          .from(row.querySelector('.xp-rule'), { scaleX: 0, duration: 1.3, ease: 'expo.inOut' })
          .from(row.querySelectorAll('.xp-in'), { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.06 }, 0.15)
      })
      gsap.from('.xp-side', { opacity: 0, y: 24, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: root.current, start: 'top 75%' } })
    },
    { scope: root },
  )

  return (
    <section id="experience" ref={root} className="px-4 pb-[12svh] md:px-8">
      <div className="grid gap-x-6 gap-y-10 md:grid-cols-12">
        {/* sticky side column */}
        <div className="md:col-span-4">
          <div className="md:sticky md:top-8">
            <p className="xp-side label text-bone/50">(05) Experience</p>
            <h2 className="xp-side display mt-6 text-[clamp(2.4rem,5.2vw,5.5rem)]">
              The road <em className="accent">so far</em>
            </h2>
            <p className="xp-side mt-5 max-w-[22rem] text-[0.98rem] leading-snug text-bone/75">
              Building for the web since {site.since}: agency work, freelance clients, and a lot of self-taught late nights.
            </p>
            <a
              href={site.resume}
              target="_blank"
              rel="noreferrer"
              className="xp-side group mt-7 inline-flex items-center gap-3 rounded-full border border-bone/30 py-2.5 pl-5 pr-3 text-sm font-medium uppercase tracking-tight transition-colors duration-500 hover:border-lime hover:bg-lime hover:text-ink"
            >
              Résumé
              <span className="grid h-6 w-6 place-items-center rounded-full bg-lime text-ink transition-all duration-500 ease-expo group-hover:-rotate-45 group-hover:bg-ink group-hover:text-lime">
                →
              </span>
            </a>
          </div>
        </div>

        {/* timeline */}
        <ol className="md:col-span-8">
          {experience.map((x, i) => (
            <li key={x.role} className="xp-row relative grid grid-cols-12 gap-x-4 gap-y-2 py-6 md:py-8">
              <div className="xp-rule absolute inset-x-0 top-0 h-px origin-left bg-bone/20" />
              <span className="col-span-2 overflow-hidden md:col-span-1">
                <span className="xp-in label block pt-2 text-bone/50">0{i + 1}</span>
              </span>
              <div className="col-span-10 md:col-span-7">
                <h3 className="display overflow-hidden text-[clamp(1.7rem,3.6vw,3.6rem)]">
                  <span className="xp-in block pb-[0.08em]">{x.role}</span>
                </h3>
                <p className="mt-3 overflow-hidden">
                  <span className="xp-in block max-w-[30rem] text-[0.98rem] leading-snug text-bone/75">{x.body}</span>
                </p>
              </div>
              <div className="col-span-10 col-start-3 overflow-hidden md:col-span-4 md:col-start-9 md:text-right">
                <span className="xp-in block">
                  <span className="accent text-[clamp(1.5rem,2.6vw,2.4rem)] leading-none">{x.span}</span>
                  <span className="label mt-1 block text-bone/50">{x.org}</span>
                </span>
              </div>
            </li>
          ))}
          <li className="h-px bg-bone/20" aria-hidden />
        </ol>
      </div>
    </section>
  )
}
