import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/**
 * Liquid glass surface.
 * Chromium: the backdrop is run through an SVG displacement filter whose map is generated
 * to the element's exact size, so the rim bends what is behind it (with a little
 * chromatic split). Other engines get a frosted blur fallback from the .lg class.
 */
const isChromium =
  typeof navigator !== 'undefined' && /Chrome\//.test(navigator.userAgent) && !/Edg\/1[0-7]\./.test(navigator.userAgent)

function displacementMap(w: number, h: number, r: number, edge: number) {
  const inner = Math.max(r - edge * 0.5, 0)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<linearGradient id="x" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff0000"/><stop offset="1" stop-color="#000000"/></linearGradient>
<linearGradient id="y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00ff00"/><stop offset="1" stop-color="#000000"/></linearGradient>
</defs>
<rect width="${w}" height="${h}" fill="#000"/>
<rect width="${w}" height="${h}" rx="${r}" fill="url(#x)"/>
<rect width="${w}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:screen"/>
<rect x="${edge}" y="${edge}" width="${Math.max(w - edge * 2, 0)}" height="${Math.max(h - edge * 2, 0)}" rx="${inner}" fill="#808000" style="filter:blur(${edge * 0.55}px)"/>
</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

type Props = {
  children?: ReactNode
  className?: string
  style?: CSSProperties
  /** corner radius in px (use a large number for pills / circles) */
  radius?: number
  /** refraction strength in px */
  strength?: number
  /** width of the refracting rim in px */
  edge?: number
  /** how much what is behind is softened, in px */
  blur?: number
}

export function LiquidGlass({ children, className = '', style, radius = 20, strength = 46, edge = 14, blur = 1.2 }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const id = 'lg' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el || !isChromium) return
    const ro = new ResizeObserver(() => {
      const w = Math.round(el.offsetWidth)
      const h = Math.round(el.offsetHeight)
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { w, h } = size
  const r = Math.min(radius, w / 2, h / 2)
  const e = Math.min(edge, w / 3, h / 3)
  const live = isChromium && w > 0 && h > 0
  const filter = `url(#${id}) blur(${blur}px) saturate(1.7) brightness(1.1)`

  return (
    <div
      ref={ref}
      className={`lg ${className}`}
      style={{
        borderRadius: radius,
        ...(live ? { backdropFilter: filter, WebkitBackdropFilter: filter } : null),
        ...style,
      }}
    >
      {live && (
        <svg aria-hidden width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }}>
          <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage href={displacementMap(w, h, r, e)} x="0" y="0" width={w} height={h} result="map" preserveAspectRatio="none" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={strength} xChannelSelector="R" yChannelSelector="G" result="dr" />
            <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={strength * 0.88} xChannelSelector="R" yChannelSelector="G" result="dg" />
            <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={strength * 0.76} xChannelSelector="R" yChannelSelector="G" result="db" />
            <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  )
}
