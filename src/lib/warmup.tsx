import { useFrame } from '@react-three/fiber'
import { useCallback, useRef, useState } from 'react'

/**
 * A scene stays "warm" (rendering even though it is off screen) until WarmFrames reports that
 * enough frames have actually been drawn. That moves shader compilation, texture uploads and
 * geometry builds to page load, behind the preloader, instead of freezing the scroll the first
 * time each scene comes into view.
 */
export function useWarmup() {
  const [warm, setWarm] = useState(true)
  const done = useCallback(() => setWarm(false), [])
  return [warm, done] as const
}

/** Counts drawn frames rather than time, so a throttled tab still finishes its warm-up. */
export function WarmFrames({ onDone, frames = 45, minMs = 2500 }: { onDone: () => void; frames?: number; minMs?: number }) {
  const n = useRef(0)
  const t0 = useRef(0)
  useFrame(() => {
    if (n.current < 0) return
    if (n.current === 0) t0.current = performance.now()
    n.current++
    if (n.current >= frames && performance.now() - t0.current >= minMs) {
      n.current = -1
      onDone()
    }
  })
  return null
}
