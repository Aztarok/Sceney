import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PlaylistScreen } from "@/components/playlist-screen";
import { getCurrentUser } from "@/lib/auth";
import { isPlaylistId, parsePlaylist } from "@/lib/playlist";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Playlist" };

export default async function PlaylistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isPlaylistId(id)) notFound();
  const client = getSupabaseConfig() ? await createClient() : null;
  const [user, result] = await Promise.all([
    getCurrentUser(),
    client
      ?.from("playlists")
      .select("id,owner_id,title,is_public,revision,items")
      .eq("id", id)
      .maybeSingle(),
  ]);
  if (!result || result.error)
    return (
      <div className="library-empty">
        <h1>Playlist unavailable</h1>
        <p>Try opening this link again later.</p>
        <Link href="/studio" className="button secondary">
          Open studio
        </Link>
      </div>
    );
  if (!result.data) notFound();
  const playlist = parsePlaylist(result.data);
  if (!playlist) throw new Error("Invalid playlist record.");
  return (
    <>
      <Link className="library-back" href="/playlists">
        <ArrowLeft size={15} /> Playlists
      </Link>
      <PlaylistScreen
        key={playlist.id + ":" + playlist.revision}
        initial={playlist}
        owner={!!user && user.id === result.data.owner_id}
      />
    </>
  );
}
