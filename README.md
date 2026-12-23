# Concert tracker

Shows concerts, parties and festivals near you by the artists in your Spotify,
with the ones you have played most at the top.

Two private files sit in `public/` and stay out of git. Without them the app shows
invented samples from `src/lib/sample.ts`.

- `events.json`: real shows from Evenitto's public search. `npm run events` rebuilds it
  (about 30 seconds). Set `TICKETMASTER_KEY` to add
  Ticketmaster; without it only Evenitto is read. Programme pages of Doornroosje and
  Volek are read too (`scripts/sites.mjs`). Ask Evenitto and those sites before making the app public.
- `my-spotify.json`: artists read from Spotify, with the lists they came from.
  `node scripts/rank-listening.mjs lists.json` rebuilds it.

## The website

Pushing to `main` puts the app on GitHub Pages (Settings, Pages, Source: GitHub Actions).
The site is public, so it never gets the two files above. It gets `public/sealed.json`: both
lists, encrypted for the devices in `devices.json`. A new device shows a code on its first
visit. Add it to `devices.json` as `{ "name": "...", "code": "..." }` and run `npm run seal`.

Spotify shares no lifetime play counts, so the order is estimated from yearly top songs
and each month's top artists. Adding the "extended streaming history" file on the Spotify
screen replaces the estimate with exact counts; that file is read in the browser only.

`src/data/event-sources.json` lists the other sources and what each one allows.

```
npm install
npm run dev     # start the app
npm test        # all tests
npm run build   # type-check and build to dist/
```

- `src/lib/rank.ts`: how shows are scored, filtered and ordered
- `src/views`: Shows, Artists, Saved and Spotify screens
- `src/lib/match.ts`: finds your artists in event titles, leaving out tribute nights
- `src/lib/history.ts`: counts plays from Spotify's files
- `src/lib/live.ts`: turns both data files into artists and shows
