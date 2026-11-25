import Link from "next/link";

export default function MissingPlaylist() {
  return (
    <div className="library-empty">
      <h1>Playlist unavailable</h1>
      <p>It may be private, or the link may be incorrect.</p>
      <Link href="/playlists" className="button secondary">
        Browse playlists
      </Link>
    </div>
  );
}
