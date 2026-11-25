"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ListPlus, X } from "lucide-react";
import { PLAYLIST_TITLE_LIMIT, type Playlist } from "@/lib/playlist";
import { appendPlaylistFiles, createPrivatePlaylist, validatePlaylistFiles } from "@/lib/playlist-client";
import { useVideoStore } from "./video-store-provider";

export function SaveQueue() {
  const videos = useVideoStore((state) => state.videos);
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Playlist | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  function open() {
    const files = videos.flatMap((video) => video.source === "file" ? [video.file] : []);
    setFiles(files);
    setTitle("");
    setDraft(null);
    setSaved(false);
    setError("");
    dialog.current?.showModal();
  }

  async function save() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    let playlist = draft;
    try {
      validatePlaylistFiles(0, files);
      playlist ??= await createPrivatePlaylist(title.trim());
      setDraft(playlist);
      await appendPlaylistFiles(playlist, files);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this queue. Try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <>
    <button className="button secondary" type="button" onClick={open} disabled={!videos.length}>
      <ListPlus size={16} /> Save as playlist
    </button>
    <dialog ref={dialog} className="dialog" aria-labelledby="save-queue-title"
      onCancel={(event) => { if (pending.current) event.preventDefault(); }}
      onClose={() => setFiles([])}>
      <div className="dialog-heading">
        <ListPlus size={22} />
        <button type="button" className="icon-button" aria-label="Close" disabled={busy} onClick={() => dialog.current?.close()}><X size={19} /></button>
      </div>
      <h2 id="save-queue-title">{saved ? "Playlist saved" : "Save this queue"}</h2>
      {saved && draft ? <div className="add-form">
        <p role="status">Your private playlist is ready. You can share it from the playlist page.</p>
        <Link className="button primary" href={`/playlists/${draft.id}`}>Open playlist</Link>
      </div> : <form className="add-form" aria-busy={busy}
        onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <label htmlFor="queue-title-input">Playlist name</label>
        <input id="queue-title-input" value={title} onChange={(event) => setTitle(event.target.value)}
          maxLength={PLAYLIST_TITLE_LIMIT} required autoFocus disabled={busy || Boolean(draft)} />
        <p className="field-help">This uploads {files.length} {files.length === 1 ? "file" : "files"} to your account in queue order. Only you can view the playlist until you share it.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        {draft && !busy && <Link className="text-button" href={`/playlists/${draft.id}`}>Open the private playlist</Link>}
        <button className="button primary" type="submit" disabled={busy || !title.trim()}>
          {busy ? "Saving files…" : draft ? "Retry upload" : "Save private playlist"}
        </button>
      </form>}
    </dialog>
  </>;
}
