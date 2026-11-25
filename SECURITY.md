# Security scope

## Accounts and playlists

- Supabase Auth handles email/password signup, sign-in, confirmation, password recovery, and sign-out. Server-rendered pages verify the user with Supabase. The frontend uses the project URL and publishable key.
- Postgres row-level security permits guests and other users to read public playlists. A registered owner can also read and edit their private playlists. Inserts default to private, with the current user as owner. The database restricts which columns clients can write.
- The private `playlist-media` bucket allows owners to upload to their playlist directories. Public file reads require the path to appear in a currently public playlist owned by the uploader. Immutable paths and revision checks protect against accidental overwrites.
- Playback requests go through the app. The media route requests a short-lived Storage URL using the viewer's access, streams the requested bytes, and sends a private, no-store response. Revoking sharing affects future access. A viewer can keep media already downloaded while the playlist was public.

## Browser and deployment

Local studio files use browser object URLs, which are released when the queue is cleared. Saving a queue to an account explicitly uploads the files. External playlist links open their original websites.

The CSP uses a fresh script nonce per request, allows connections to the configured Supabase origin, and permits local blob playback and same-origin media. Serve the production app over HTTPS and preserve its CSP and private cache headers.

Keep passwords, service-role keys and database connection strings out of client variables and source control. Set `NEXT_PUBLIC_SITE_URL` and the Supabase Auth redirect allowlist for each deployment. Keep the package lockfile and rerun the release checks after upgrades.
