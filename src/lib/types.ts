export type ShowKind = 'concert' | 'party' | 'festival'

export interface Artist {
  id: string
  name: string
  genre: string
  /** Position in the user's Spotify top artists (1 = most played), or null if outside it. */
  topRank: number | null
  followed: boolean
  likedSongs: number
  /** Times the user has ever played this artist, replays included. Sets the ranking. */
  plays: number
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
  priceFrom?: number
  soldOut?: boolean
  /** Direct ticket page. Without one, links go to the venue's site. */
  ticketUrl?: string
}

export interface City {
  name: string
  lat: number
  lng: number
}

/** A show joined with the user's taste and location. */
export interface RankedShow extends Show {
  /** Artists the user knows, best match first. */
  artists: Artist[]
  distanceKm: number
  /** Further dates by the same artist, when folded into this one. */
  more?: RankedShow[]
}
