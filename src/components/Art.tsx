import { useState } from 'react'
import type { RankedShow } from '../lib/types'
import { imageUrl } from '../lib/format'

/** The event's own picture, or the poster drawing when there is none or it fails to load. */
export function Picture({ show, wide }: { show: RankedShow; wide?: boolean }) {
  const [failed, setFailed] = useState<string>()
  const src = show.image && imageUrl(show.image, wide ? 828 : 256)
  if (!src || failed === src) return <Art seed={show.artists[0]?.id ?? show.id} />
  return <img className="art" src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(src)} />
}

/** Screen-print style drawing, fixed per artist. */
export function Art({ seed }: { seed: string }) {
  let h = 7
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  // Mix the high bits down; a plain modulo barely varies between names.
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0
  h = (h ^ (h >>> 13)) >>> 0
  const kind = h % 4
  const turn = (h >> 4) % 360
  return (
    <svg className="art" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="200" height="200" className="a1" />
      {kind === 0 && (
        <g transform={`rotate(${turn} 100 100)`}>
          {[...Array(12)].map((_, i) => (
            <path key={i} d="M100 100L82-60H118Z" className="a2" transform={`rotate(${i * 30} 100 100)`} />
          ))}
          <circle cx="100" cy="100" r="46" className="a3" />
        </g>
      )}
      {kind === 1 &&
        [130, 106, 82, 58, 34, 12].map((r, i) => (
          <circle key={r} cx={70 + i * 9} cy={130 - i * 9} r={r} className={['a2', 'a1', 'a3'][i % 3]} />
        ))}
      {kind === 2 && (
        <>
          <circle cx={60 + (h % 80)} cy="72" r="48" className="a3" />
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d={`M-20 ${104 + i * 26}q30-26 60 0t60 0 60 0 60 0V220H-20Z`}
              className={i % 2 ? 'a1' : 'a2'}
              transform={`translate(${i % 2 ? -18 : 0})`}
            />
          ))}
        </>
      )}
      {kind === 3 && (
        <>
          <path d="M0 200L200 0V200Z" className="a3" />
          {[...Array(64)].map((_, i) => {
            const x = i % 8
            const y = Math.floor(i / 8)
            return <circle key={i} cx={12.5 + x * 25} cy={12.5 + y * 25} r={1.5 + (x + y) * 0.75} className="a2" />
          })}
        </>
      )}
    </svg>
  )
}
