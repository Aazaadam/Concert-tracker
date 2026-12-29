export type ShowKind = 'concert' | 'party' | 'festival'

export interface Artist {
  id: string
  name: string
  genre: string
  /** Position in the user's Spotify top artists (1 = most played), or null if outside it. */
  topRank: number | null
  followed: boolean
  likedSongs: number
  /** Times the user has ever played this artist, replays included. Sets the ranking. 0 if unknown. */
  plays: number
  /** Estimate from Spotify's yearly top songs, used while exact plays are unknown. */
  points?: number
}

export interface Venue {
  name: string
  city: string
  lat: number
  lng: number
  url?: string
}

export interface Show {
  id: string
  kind: ShowKind
  /** Set for festivals and club nights that have their own name. */
  title?: string
  artistIds: string[]
  venue: Venue
  start: Date
  /** The listing gives a day but no time; start is then the end of that day. */
  noTime?: boolean
  priceFrom?: number
  soldOut?: boolean
  /** Sold out, but the venue runs its own resale. */
  resale?: boolean
  persian?: boolean
  /** Address of the event's picture on the site it came from. */
  image?: string
  /** Direct ticket page. Without one, links go to the venue's site. */
  ticketUrl?: string
  /** Where a real listing came from. */
  source?: { name: string; trust?: { score: number; reviews: number } }
}

export interface City {
  name: string
  lat: number
  lng: number
}

/** A show joined with the user's taste and location. */
export interface RankedShow extends Show {
  /** Artists the user knows, best match first. Empty when none are. */
  artists: Artist[]
  distanceKm: number
  /** Further dates by the same artist, when folded into this one. */
  more?: RankedShow[]
}
