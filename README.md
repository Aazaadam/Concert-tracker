# Concert tracker

Shows concerts, parties and festivals near you by the artists in your Spotify,
with the ones that matter most to you at the top.

This is the interface only. It runs on invented sample data (`src/lib/sample.ts`);
Spotify sign-in and live listings are not connected yet.

```
npm install
npm run dev     # start the app
npm test        # ranking and date-filter tests
npm run build   # type-check and build to dist/
```

- `src/lib/rank.ts`: how shows are scored, filtered and ordered
- `src/views`: Shows, Artists, Saved and Spotify screens
