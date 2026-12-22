import { useEffect, useRef } from 'react'
import type { RankedShow } from '../lib/types'
import { dayMonth, km, kindLabel, longDate, price, ticketHref, time } from '../lib/format'
import { reason } from '../lib/rank'
import { Art } from './Art'
import { headline } from './ShowRow'

interface Props {
  show: RankedShow
  others: RankedShow[]
  saved: boolean
  onSave: () => void
  onOpen: (id: string) => void
  onClose: () => void
}

export function ShowDialog({ show, others, saved, onSave, onOpen, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const href = ticketHref(show)
  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => d?.close()
  }, [])
  useEffect(() => { ref.current?.scrollTo(0, 0) }, [show.id])

  return (
    <dialog
      ref={ref}
      aria-labelledby="show-name"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet">
        <button className="close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
        <Art seed={show.artists[0].id} />
        <div className="body">
          <h2 id="show-name">{headline(show)}</h2>
          {show.kind === 'party' && show.title && <p>at {show.title}</p>}
          <dl>
            <div><dt>When</dt><dd>{longDate(show.start)}, {time(show.start)}</dd></div>
            <div><dt>Where</dt><dd>{show.venue.name}, {show.venue.city} ({km(show.distanceKm)} away)</dd></div>
            <div><dt>Tickets</dt><dd>{price(show)}</dd></div>
            <div><dt>Type</dt><dd>{kindLabel[show.kind]}</dd></div>
          </dl>
          <h3>Artists you know</h3>
          <ul className="known">
            {show.artists.map((a) => (
              <li key={a.id}><b>{a.name}</b><span>{reason(a)}</span></li>
            ))}
          </ul>
          {others.length > 0 && (
            <>
              <h3>Other dates</h3>
              <ul className="known">
                {others.map((o) => (
                  <li key={o.id}>
                    <button className="link" onClick={() => onOpen(o.id)}>{dayMonth(o.start)}, {o.venue.name}</button>
                    <span>{o.venue.city}, {km(o.distanceKm)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="actions">
            {href && (
              <a className="btn" href={href} target="_blank" rel="noreferrer">
                {show.ticketUrl ? 'Get tickets' : `Tickets at ${show.venue.name}`}
              </a>
            )}
            <button className="btn quiet" aria-pressed={saved} onClick={onSave}>{saved ? 'Saved' : 'Save show'}</button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
