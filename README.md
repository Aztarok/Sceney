# Sceney

Sceney plays a queue of local videos in your browser. Sign in to save playlists of uploaded media and web links and share them with other people.

## Run the app

Use Node.js 22.15 or newer.

```sh
npm ci
npm run dev
```

Open [the local studio](http://localhost:3000/studio) to choose videos or drop them onto the player. Drag clips to reorder them. Use keys 1–9 to jump between clips, Space to play or pause, and the arrow keys to move through the queue. Local files stay in the tab. Closing or refreshing the page clears the queue. The studio works with the Supabase settings left blank.

## Connect Supabase

1. Use a Supabase project with Email sign-in enabled. Apply the SQL in [the playlist migration](supabase/migrations/20261124014029_playlist_library.sql) to that project once. It creates the playlists table, its access policies, and the private `playlist-media` bucket.
2. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` to the project URL and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to its publishable key. Set `NEXT_PUBLIC_SITE_URL` to the app origin, such as `http://localhost:3000`.
3. In **Authentication → URL Configuration**, set the site URL to the app origin. Add `http://localhost:3000/auth/callback?**` to the redirect allowlist for local development. Add the same callback pattern on your exact HTTPS deployment origin for production. The query contains the return destination and may include a Supabase PKCE flow ID.
4. Restart the dev server after changing the environment. For production, set these values before running `npm run build`, then run `npm start`. Open signup to create an account. If email confirmation is enabled, open the email link in the same browser that started signup.

## Save and share a playlist

Open **Playlists** to create a private playlist. You can also assemble files in the signed-in studio, then choose **Save as playlist** to upload them in their current order. Cloud playlists accept audio and video files up to 52,428,800 bytes (about 52.4 MB) per file and up to 250 items per playlist. Playback depends on the browser's codecs. HTTPS links open on the original site.

Only the owner can change a playlist. Making it public adds it to the public directory and lets anyone open its link, view its items, and play its uploaded media. Making it private again removes it from the directory and closes access through that link. A link from a local development server works only where that server is reachable. Use a deployed app origin to share outside your machine.

## Checks

```sh
npm run typecheck
npm test
npm run build
npm run verify:release
```

The release check starts its own production server. It checks the guest studio, library and account pages, the callback redirect, cache headers, and per-request script nonces. See [SECURITY.md](SECURITY.md) for the access model.
