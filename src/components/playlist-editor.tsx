"use client";

import { useRef, useState, type FormEvent } from "react";
import { Copy, Globe2, Link2, LockKeyhole, Upload } from "lucide-react";
import { formatMegabytes } from "@/lib/file-size";
import {
  PLAYLIST_FILE_LIMIT,
  PLAYLIST_ITEM_LIMIT,
  PLAYLIST_TITLE_LIMIT,
  playlistUrl,
  type Playlist,
  type PlaylistItem,
} from "@/lib/playlist";
import { appendPlaylistFiles, type PlaylistPatch } from "@/lib/playlist-client";

export type EditOperation = (operation: () => Promise<string>) => Promise<void>;
export type SavePlaylist = (patch: PlaylistPatch) => Promise<void>;

type EditorProps = {
  playlist: Playlist;
  busy: boolean;
  save: SavePlaylist;
  onSaved: (playlist: Playlist) => void;
  run: EditOperation;
};

export function PlaylistEditor({
  playlist,
  busy,
  save,
  onSaved,
  run,
}: EditorProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(playlist.title);
  const [url, setUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [shareUrl, setShareUrl] = useState("");

  function addLink(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (playlist.items.length >= PLAYLIST_ITEM_LIMIT)
        throw new Error("A playlist can hold up to 250 items.");
      const href = playlistUrl(url);
      if (!href)
        throw new Error(
          "Enter an HTTPS address without a username or password.",
        );
      const label = linkTitle.trim() || new URL(href).hostname;
      const item: PlaylistItem = {
        id: crypto.randomUUID(),
        title: label.slice(0, PLAYLIST_TITLE_LIMIT).trimEnd(),
        url: href,
      };
      await save({ items: [...playlist.items, item] });
      setUrl("");
      setLinkTitle("");
      return "Link added.";
    });
  }

  return (
    <fieldset className="playlist-editor" disabled={busy}>
      <legend className="sr-only">Edit playlist</legend>
      <div className="editor-section">
        <h2>Playlist settings</h2>
        <form
          className="editor-row"
          onSubmit={(event) => {
            event.preventDefault();
            void run(async () => {
              const name = title.trim();
              if (!name) throw new Error("Enter a playlist name.");
              await save({ title: name });
              setTitle(name);
              return "Name saved.";
            });
          }}
        >
          <label htmlFor="edit-name">Playlist name</label>
          <div className="library-input-row">
            <input
              id="edit-name"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={PLAYLIST_TITLE_LIMIT}
              required
            />
            <button
              className="button secondary"
              disabled={title.trim() === playlist.title}
            >
              Save name
            </button>
          </div>
        </form>
        <div className="sharing-controls">
          <p>
            {playlist.is_public
              ? "Anyone can view this playlist by link or in Public playlists."
              : "Only you can view this playlist."}
          </p>
          {!playlist.is_public ? (
            <button
              className="button secondary"
              onClick={() =>
                void run(async () => {
                  await save({ is_public: true });
                  return "Playlist is public. You can now copy its link.";
                })
              }
            >
              <Globe2 size={15} /> Make public
            </button>
          ) : (
            <>
              <button
                className="button secondary"
                onClick={() =>
                  void run(async () => {
                    const href = new URL(
                      "/playlists/" + playlist.id,
                      window.location.origin,
                    ).href;
                    try {
                      await navigator.clipboard.writeText(href);
                      return "Link copied.";
                    } catch {
                      setShareUrl(href);
                      return "Select and copy the link below.";
                    }
                  })
                }
              >
                <Copy size={15} /> Copy link
              </button>
              <button
                className="button ghost"
                onClick={() =>
                  void run(async () => {
                    await save({ is_public: false });
                    setShareUrl("");
                    return "Playlist is private.";
                  })
                }
              >
                <LockKeyhole size={15} /> Make private
              </button>
              {shareUrl && (
                <input
                  aria-label="Share link"
                  readOnly
                  value={shareUrl}
                  onFocus={(event) => event.target.select()}
                />
              )}
            </>
          )}
        </div>
      </div>
      <div className="editor-section">
        <h2>Add to playlist</h2>
        <div className="upload-row">
          <button
            className="button secondary"
            type="button"
            onClick={() => fileInput.current?.click()}
          >
            <Upload size={15} /> Upload files
          </button>
          <span>Audio or video · {formatMegabytes(PLAYLIST_FILE_LIMIT)} per file</span>
          <input
            type="file"
            accept="video/*,audio/*"
            multiple
            hidden
            ref={fileInput}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (files.length)
                void run(async () => {
                  onSaved(await appendPlaylistFiles(playlist, files));
                  return files.length === 1
                    ? "File added."
                    : files.length + " files added.";
                });
            }}
          />
        </div>
        <form className="editor-row" onSubmit={addLink}>
          <label htmlFor="link-url">Website link</label>
          <input
            id="link-url"
            type="url"
            placeholder="https://…"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            maxLength={4096}
            required
          />
          <label htmlFor="link-name">
            Link title <span>(optional)</span>
          </label>
          <div className="library-input-row">
            <input
              id="link-name"
              value={linkTitle}
              onChange={(event) => setLinkTitle(event.target.value)}
              maxLength={PLAYLIST_TITLE_LIMIT}
            />
            <button className="button secondary">
              <Link2 size={15} /> Add link
            </button>
          </div>
        </form>
      </div>
    </fieldset>
  );
}
