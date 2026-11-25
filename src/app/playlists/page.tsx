import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Globe2, ListVideo, LockKeyhole } from "lucide-react";
import { CreatePlaylist } from "@/components/create-playlist";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Playlists" };
const pageSize = 24;

export default async function PlaylistsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; page?: string }>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const mine = !!user && params.view !== "public";
  const view = mine ? "mine" : "public";
  const pageNumber = Number(params.page ?? 1);
  const page =
    Number.isSafeInteger(pageNumber) && pageNumber > 0 && pageNumber <= 100000
      ? pageNumber
      : 1;
  const start = (page - 1) * pageSize;
  const configured = !!getSupabaseConfig();
  const client = configured ? await createClient() : null;
  const all = client?.from("playlists").select("id,title,is_public,updated_at");
  const filtered =
    mine && user ? all?.eq("owner_id", user.id) : all?.eq("is_public", true);
  const result = await filtered
    ?.order("updated_at", { ascending: false })
    .order("id")
    .range(start, start + pageSize);
  const rows = result?.data ?? [];
  const pageHref = (n: number) => "/playlists?view=" + view + "&page=" + n;
  return (
    <>
      <div className="library-intro">
        <h1>Playlists</h1>
        <p>
          {user
            ? "Keep your clips together and decide who can watch."
            : "Watch playlists shared by the Sceney community."}
        </p>
      </div>
      {user && <CreatePlaylist />}
      <div className="library-heading">
        {user ? (
          <nav aria-label="Playlist collections" className="library-tabs">
            <Link
              aria-current={mine ? "page" : undefined}
              href="/playlists?view=mine"
            >
              My playlists
            </Link>
            <Link
              aria-current={!mine ? "page" : undefined}
              href="/playlists?view=public"
            >
              Public playlists
            </Link>
          </nav>
        ) : (
          <h2>Public playlists</h2>
        )}
      </div>
      {!configured || result?.error ? (
        <div className="library-empty">
          <h3>Playlists are unavailable right now</h3>
          <p>You can still play your own files in the studio.</p>
          <Link className="button secondary" href="/studio">
            Open studio
          </Link>
        </div>
      ) : rows.length ? (
        <ul className="library-grid">
          {rows.slice(0, pageSize).map((row) => (
            <li key={row.id}>
              <Link
                className="library-tile"
                href={"/playlists/" + row.id}
                prefetch={false}
              >
                <span className="tile-icon">
                  <ListVideo size={24} />
                </span>
                <span className="tile-text">
                  <strong>{row.title}</strong>
                  <small>
                    {row.is_public ? (
                      <Globe2 size={12} />
                    ) : (
                      <LockKeyhole size={12} />
                    )}
                    {row.is_public ? "Public" : "Private"}
                  </small>
                </span>
                <ChevronRight size={15} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="library-empty">
          <ListVideo size={28} />
          <h3>
            {page > 1
              ? "No more playlists"
              : mine
                ? "Your playlists will appear here"
                : "No public playlists yet"}
          </h3>
          <p>
            {mine
              ? "Create a playlist above to start adding clips and links."
              : "A playlist appears here when its owner makes it public."}
          </p>
        </div>
      )}
      {(page > 1 || rows.length > pageSize) && (
        <nav className="library-pages" aria-label="Collection pages">
          {page > 1 && <Link href={pageHref(page - 1)}>Previous page</Link>}
          {rows.length > pageSize && (
            <Link href={pageHref(page + 1)}>Next page</Link>
          )}
        </nav>
      )}
      {!user && configured && (
        <p className="library-signup">
          <Link href="/signup?next=/playlists">Create an account</Link> to save
          a playlist of your own.
        </p>
      )}
    </>
  );
}
