import type { Period } from '../lib/period'
import './Sky.css'

// Fixed positions, so the stars don't jump between renders.
let seed = 11
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const STARS = Array.from({ length: 90 }, () => ({
  x: random() * 100,
  y: random() * 68,
  size: 1 + random() * 2,
  opacity: 0.3 + random() * 0.7,
}))

/** Decorative sky behind a section: the sun sets and the moon rises as `period` changes. */
export default function Sky({ period }: { period: Period }) {
  return (
    <div className={`sky sky-${period}`} aria-hidden="true">
      <div className="sky-night">
        {STARS.map((star, i) => (
          <i
            key={i}
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
            }}
          />
        ))}
      </div>
      <div className="sky-sun" />
      <svg className="sky-moon" viewBox="-50 -50 100 100">
        <path d="M8 -45A46 46 0 1 0 45 14A39 39 0 0 1 8 -45Z" fill="#F3EDFF" />
      </svg>
      <svg className="sky-hills" viewBox="0 0 1440 240" preserveAspectRatio="none">
        <path d="M0 96C190 20 380 34 600 88S1060 150 1440 48V240H0Z" />
        <path d="M0 158C240 96 470 116 720 152S1180 196 1440 116V240H0Z" />
        <path d="M0 206C260 176 520 160 800 194S1260 222 1440 184V240H0Z" />
      </svg>
    </div>
  )
}
