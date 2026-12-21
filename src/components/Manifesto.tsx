import { useRef } from 'react'
import { gsap, SplitText, useGSAP } from '../lib/gsap'

export function Manifesto() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      document.fonts.ready.then(() => {
        if (!root.current) return
        // headline lights up word by word as you read down the page
        const head = SplitText.create('.mf-head', { type: 'words' })
        gsap.fromTo(
          head.words,
          { opacity: 0.12 },
          { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: '.mf-head', start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } },
        )
        // body copy rises line by line
        SplitText.create('.mf-copy', {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 110,
              duration: 1,
              ease: 'expo.out',
              stagger: 0.05,
              scrollTrigger: { trigger: '.mf-grid', start: 'top 85%' },
            }),
        })
        gsap.from('.mf-rule', { scaleX: 0, duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: '.mf-grid', start: 'top 90%' } })
      })
    },
    { scope: root },
  )

  return (
    <section id="manifesto" ref={root} className="px-4 pb-[14svh] pt-[16svh] md:px-8">
      <p className="label mb-8 text-bone/50">(02) Approach</p>
      <h2 className="mf-head display text-[clamp(2.5rem,8.4vw,10.5rem)]">
        One person. Design <em className="accent">and</em> code. No hand-off, nothing lost in <em className="accent">translation</em>.
      </h2>

      <div className="mf-grid relative mt-14 grid gap-6 pt-6 md:mt-20 md:grid-cols-12">
        <div className="mf-rule absolute inset-x-0 top-0 h-px origin-left bg-bone/20" />
        <p className="label md:col-span-3">(Because)</p>
        <p className="mf-copy text-[1.05rem] leading-snug text-bone/90 md:col-span-4 md:col-start-5">
          I’m Shayan, a web designer and front-end developer building for the web since 2020. Most sites lose their edge somewhere
          between the mock-up and the build. I close that gap by doing both, in React or on Webflow, WordPress and Wix.
        </p>
        <p className="mf-copy text-[1.05rem] leading-snug text-bone/90 md:col-span-4">
          That means fewer meetings, faster decisions and a site that behaves the way it was drawn. I take on a select number of
          projects each year so each one gets real attention, and I vibe code with Claude to get from idea to working build sooner.
        </p>
      </div>
    </section>
  )
}
