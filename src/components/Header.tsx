import { scrollToTarget } from '../lib/scroll'
import { site } from '../content'
import { LiquidGlass } from './LiquidGlass'

/** The top bar: three liquid-glass capsules that stay in place over every section. */
export function Header({ ready }: { ready: boolean }) {
  const pill = 'pointer-events-auto flex h-9 items-center px-3.5 md:h-10 md:px-4'
  // a little ink in the glass keeps the labels readable when bright type scrolls underneath
  const glass = { radius: 999, strength: 26, edge: 10, blur: 5, style: { backgroundColor: 'rgb(10 11 8 / 0.55)' } }
  return (
    <header
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 flex items-start justify-between p-3 transition-[opacity,translate] duration-1000 ease-expo md:p-5 ${
        ready ? 'translate-y-0 opacity-100 delay-500' : '-translate-y-4 opacity-0'
      }`}
    >
      <LiquidGlass {...glass} className={pill}>
        <a
          href="#intro"
          onClick={(e) => {
            e.preventDefault()
            scrollToTarget(0)
          }}
          className="text-sm font-medium uppercase tracking-tight"
        >
          {site.name}
          <sup className="text-lime">®</sup>
        </a>
      </LiquidGlass>

      {/* the glass sets its own position, so the centring lives on a wrapper */}
      <div className="absolute left-1/2 top-5 hidden -translate-x-1/2 md:block">
        <LiquidGlass {...glass} className={pill}>
          <span className="label whitespace-nowrap text-bone/70">{site.role}</span>
        </LiquidGlass>
      </div>

      <LiquidGlass {...glass} className={pill}>
        <span className="text-sm font-medium uppercase tracking-tight">
          Folio <span className="accent !text-bone">’{site.year.slice(2)}</span>
        </span>
      </LiquidGlass>
    </header>
  )
}
