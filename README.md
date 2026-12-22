# Concert tracker

Shows concerts, parties and festivals near you by the artists in your Spotify,
with the ones you have played most at the top.

This is the interface only. It mostly runs on invented sample data (`src/lib/sample.ts`);
Spotify sign-in and live listings are not connected yet. The exception is a short
list of real, unconfirmed events in `src/data/event-sources.json`, which also records
the listing sources to connect and what each one allows.

```
npm install
npm run dev     # start the app
npm test        # ranking and date-filter tests
npm run build   # type-check and build to dist/
```

- `src/lib/rank.ts`: how shows are scored, filtered and ordered
- `src/views`: Shows, Artists, Saved and Spotify screens
