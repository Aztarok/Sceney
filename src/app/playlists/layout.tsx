import Link from "next/link";
import { Brand } from "@/components/brand";
import { getCurrentUser } from "@/lib/auth";
import "./playlists.css";

export default async function PlaylistsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  return (
    <div className="app-shell library-shell">
      <a className="skip-link" href="#playlist-main">
        Skip to playlists
      </a>
      <header className="topbar">
        <Link href="/" className="brand-link" aria-label="Sceney home">
          <Brand />
        </Link>
        <nav aria-label="Main" className="library-nav">
          <Link href="/studio">Studio</Link>
          <Link href="/playlists">Playlists</Link>
          {!user && (
            <Link href="/login?next=/playlists" className="button secondary">
              Sign in
            </Link>
          )}
        </nav>
      </header>
      <main id="playlist-main" className="library-main">
        {children}
      </main>
    </div>
  );
}
