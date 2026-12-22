import type { City } from '../lib/types'
import type { Listing } from '../lib/listings'
import { distanceKm } from '../lib/rank'
import { dayMonth, km, kindLabel, weekday } from '../lib/format'
import { SaveButton } from './SaveButton'

export function ListingRow({ item, city, saved, onSave }: { item: Listing; city: City; saved: string[]; onSave: (id: string) => void }) {
  const { source } = item
  return (
    <li className="row">
      <time dateTime={`${item.date.getFullYear()}-${String(item.date.getMonth() + 1).padStart(2, '0')}-${String(item.date.getDate()).padStart(2, '0')}`}>
        <b>{dayMonth(item.date)}</b>
        {weekday(item.date)}
      </time>
      <div className="who">
        <h3>{item.title}</h3>
        <p>
          {item.venue}, {item.city} · {km(distanceKm(city, item))}
          {source.trust && <><br />{source.name} scores {source.trust.score} of 5 on Trustpilot ({source.trust.reviews} reviews)</>}
        </p>
      </div>
      <p className="why">
        <span>{kindLabel[item.kind]} · <a className="tickets" href={source.url} target="_blank" rel="noreferrer">
          {source.sells ? 'Tickets' : 'Details'} on {source.name}
        </a></span>
      </p>
      <SaveButton name={item.title} saved={saved.includes(item.id)} onToggle={() => onSave(item.id)} />
    </li>
  )
}
