/** Brand mark: a leaf-shaped lens with a single eye. */
export function Mark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M4 28C4 14.7 14.7 4 28 4c0 13.3-10.700 24-24 24Zm14-11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
      />
    </svg>
  )
}

/** Six-spoke spark used as a small ornament. */
export function Spark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M12 1v22M2.5 6.5l19 11M2.5 17.5l19-11" />
      </g>
    </svg>
  )
}
