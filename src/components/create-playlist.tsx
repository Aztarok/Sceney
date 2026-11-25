"use client";

import { useState, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { createPrivatePlaylist } from "@/lib/playlist-client";
import { PLAYLIST_TITLE_LIMIT } from "@/lib/playlist";

export function CreatePlaylist() {
  const router = useRouter();
  const creating = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating.current) return;
    creating.current = true;
    setPending(true);
    setError("");
    try {
      const name = new FormData(event.currentTarget).get("title");
      const playlist = await createPrivatePlaylist(
        typeof name === "string" ? name : "",
      );
      router.push("/playlists/" + playlist.id);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Couldn’t create this playlist.",
      );
      creating.current = false;
      setPending(false);
    }
  }
  return (
    <section className="library-create" aria-labelledby="create-heading">
      <div>
        <h2 id="create-heading">New playlist</h2>
        <p>Only you can see it until you share it.</p>
      </div>
      <form onSubmit={submit}>
        <label className="sr-only" htmlFor="playlist-name">
          Playlist name
        </label>
        <input
          id="playlist-name"
          name="title"
          placeholder="Playlist name"
          required
          maxLength={PLAYLIST_TITLE_LIMIT}
        />
        <button className="button primary" disabled={pending}>
          <Plus size={16} />
          {pending ? "Creating…" : "Create playlist"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
