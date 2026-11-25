"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
    ArrowDown,
    ArrowUp,
    CircleAlert,
    ExternalLink,
    Film,
    Globe2,
    Link2,
    ListVideo,
    LockKeyhole,
    MonitorPlay,
    Pencil,
    SkipBack,
    SkipForward,
    Trash2,
    X,
} from "lucide-react";
import { PLAYLIST_BUCKET, type Playlist, type PlaylistItem } from "@/lib/playlist";
import { PlaylistRefreshError, updatePlaylist, type PlaylistPatch } from "@/lib/playlist-client";
import { createClient } from "@/lib/supabase/client";
import { PlaylistEditor } from "./playlist-editor";

export function PlaylistScreen({ initial, owner }: { initial: Playlist; owner: boolean }) {
    const [playlist, setPlaylist] = useState(initial);
    const [editing, setEditing] = useState(owner && !initial.items.length);
    const [busy, setBusy] = useState(false);
    const locked = useRef(false);
    const [notice, setNotice] = useState("");
    const [errorToast, setErrorToast] = useState<{ message: string; reload: boolean } | null>(null);
    const [selection, setSelection] = useState({
        id: initial.items[0]?.id,
        play: false,
        revision: 0,
    });
    const [mediaError, setMediaError] = useState("");
    const player = useRef<HTMLVideoElement>(null);
    const { items } = playlist;
    const index = Math.max(
        0,
        items.findIndex((item) => item.id === selection.id),
    );
    const current = items[index];

    function select(item: PlaylistItem | undefined) {
        if (!item) return;
        setMediaError("");
        setSelection((old) => ({
            id: item.id,
            play: true,
            revision: old.revision + 1,
        }));
    }

    const onKey = useEffectEvent((event: KeyboardEvent) => {
        if (
            event.repeat ||
            event.ctrlKey ||
            event.altKey ||
            event.metaKey ||
            event.defaultPrevented
        )
            return;
        const target = event.target;
        if (
            target instanceof HTMLElement &&
            (target.isContentEditable || target.closest("input, textarea, select, dialog, video"))
        )
            return;
        let next: PlaylistItem | undefined;
        if (/^[1-9]$/.test(event.key)) next = items[Number(event.key) - 1];
        else if (event.key === "ArrowRight") next = items[index + 1];
        else if (event.key === "ArrowLeft") next = items[index - 1];
        else if (
            event.code === "Space" &&
            player.current &&
            !(target instanceof HTMLElement && target.closest("a, button, summary"))
        ) {
            event.preventDefault();
            if (player.current.paused)
                void player.current
                    .play()
                    .catch(() => setMediaError("Press play in the player to start."));
            else player.current.pause();
        }
        if (next) {
            event.preventDefault();
            select(next);
        }
    });
    useEffect(() => {
        const handler = (event: KeyboardEvent) => onKey(event);
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, []);

    async function run(operation: () => Promise<string>) {
        if (!owner || locked.current) return;
        locked.current = true;
        setBusy(true);
        setErrorToast(null);
        setNotice("");
        try {
            setNotice(await operation());
        } catch (error) {
            setErrorToast({
                message: error instanceof Error ? error.message : "Couldn’t save the change. Try again.",
                reload: error instanceof PlaylistRefreshError,
            });
        } finally {
            locked.current = false;
            setBusy(false);
        }
    }
    async function save(patch: PlaylistPatch) {
        setPlaylist(await updatePlaylist(playlist, patch));
    }
    function move(from: number, to: number) {
        const item = items[from];
        if (!item || to < 0 || to >= items.length) return;
        void run(async () => {
            const ordered = [...items];
            ordered.splice(from, 1);
            ordered.splice(to, 0, item);
            await save({ items: ordered });
            return "Order saved.";
        });
    }
    function remove(item: PlaylistItem) {
        void run(async () => {
            await save({ items: items.filter((entry) => entry.id !== item.id) });
            setMediaError("");
            if ("path" in item) {
                const { error } = await createClient()
                    .storage.from(PLAYLIST_BUCKET)
                    .remove([item.path]);
                if (error) return "Item removed. Its stored file could not be deleted.";
            }
            return "Item removed.";
        });
    }

    return (
        <>
            <div className="library-intro playlist-intro">
                <div>
                    <h1>{playlist.title}</h1>
                    <p className="playlist-meta">
                        {playlist.is_public ? <Globe2 size={14} /> : <LockKeyhole size={14} />}
                        {playlist.is_public ? "Public playlist" : "Private playlist"} ·{" "}
                        {items.length} {items.length === 1 ? "item" : "items"}
                    </p>
                </div>
                {owner && (
                    <button
                        className="button secondary"
                        aria-expanded={editing}
                        aria-controls="playlist-tools"
                        onClick={() => setEditing(!editing)}
                        disabled={busy}
                    >
                        <Pencil size={15} /> {editing ? "Close editor" : "Edit playlist"}
                    </button>
                )}
            </div>
            {owner && (
                <div id="playlist-tools" hidden={!editing}>
                    <PlaylistEditor
                        playlist={playlist}
                        busy={busy}
                        save={save}
                        onSaved={setPlaylist}
                        run={run}
                    />
                </div>
            )}
            {owner && (
                <div className="playlist-feedback" role="status" aria-live="polite">
                    {busy ? "Saving…" : notice}
                </div>
            )}
            {owner && errorToast && (
                <div className="playlist-error-toast">
                    <CircleAlert size={20} aria-hidden="true" />
                    <div>
                        <p role="alert">{errorToast.message}</p>
                        {errorToast.reload && (
                            <button type="button" className="text-button" onClick={() => window.location.reload()}>
                                Reload playlist
                            </button>
                        )}
                    </div>
                    <button type="button" className="icon-button" aria-label="Dismiss error" onClick={() => setErrorToast(null)}>
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>
            )}
            <div className="studio-grid playlist-grid">
                <section className="player-card" aria-label="Playlist player">
                    <div className="panel-heading">
                        <span>
                            <MonitorPlay size={16} />
                            Player
                        </span>
                        {current && (
                            <span className="panel-meta">
                                {index + 1} / {items.length}
                            </span>
                        )}
                    </div>
                    <div className="player-stage">
                        {!current ? (
                            <div className="player-empty">
                                <ListVideo size={35} />
                                <h2>This playlist is empty</h2>
                                {owner && <p>Upload a file or add a link in the editor.</p>}
                            </div>
                        ) : "url" in current ? (
                            <div className="player-empty">
                                <Link2 size={31} />
                                <h2>{current.title}</h2>
                                <p>{new URL(current.url).hostname}</p>
                                <a
                                    className="button secondary"
                                    href={current.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Open original <ExternalLink size={14} />
                                </a>
                            </div>
                        ) : (
                            <div className="video-player">
                                <video
                                    key={current.id + ":" + selection.revision}
                                    ref={player}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    aria-label={current.title}
                                    src={"/playlists/" + playlist.id + "/media/" + current.id}
                                    autoPlay={selection.play && current.id === selection.id}
                                    onEnded={() => select(items[index + 1])}
                                    onError={() =>
                                        setMediaError(
                                            "This file could not be played. Check your access and browser format support.",
                                        )
                                    }
                                />
                                {mediaError && (
                                    <p className="player-error" role="alert">
                                        {mediaError}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="player-toolbar">
                        <div className="now-playing">
                            <strong>{current?.title ?? "No item selected"}</strong>
                        </div>
                        <div className="transport">
                            <button
                                className="icon-button"
                                aria-label="Previous item"
                                disabled={!index}
                                onClick={() => select(items[index - 1])}
                            >
                                <SkipBack size={18} />
                            </button>
                            <button
                                className="icon-button"
                                aria-label="Next item"
                                disabled={index + 1 >= items.length}
                                onClick={() => select(items[index + 1])}
                            >
                                <SkipForward size={18} />
                            </button>
                        </div>
                    </div>
                </section>
                <section className="queue-card playlist-queue" aria-label="Playlist items">
                    <div className="panel-heading">
                        <span>
                            <ListVideo size={16} />
                            Play order
                        </span>
                        <span className="count">{items.length}</span>
                    </div>
                    <ol className="playlist-tracks">
                        {items.map((item, position) => (
                            <li key={item.id} className={item.id === current?.id ? "selected" : ""}>
                                <button
                                    className="track-select"
                                    onClick={() => select(item)}
                                    aria-current={item.id === current?.id ? "true" : undefined}
                                >
                                    <span className="track-number">{position + 1}</span>
                                    {"path" in item ? <Film size={16} /> : <Link2 size={16} />}
                                    <span>{item.title}</span>
                                </button>
                                {owner && editing && (
                                    <div className="track-actions">
                                        <button
                                            className="icon-button"
                                            aria-label={"Move " + item.title + " up"}
                                            disabled={busy || position === 0}
                                            onClick={() => move(position, position - 1)}
                                        >
                                            <ArrowUp size={13} />
                                        </button>
                                        <button
                                            className="icon-button"
                                            aria-label={"Move " + item.title + " down"}
                                            disabled={busy || position === items.length - 1}
                                            onClick={() => move(position, position + 1)}
                                        >
                                            <ArrowDown size={13} />
                                        </button>
                                        <button
                                            className="icon-button"
                                            aria-label={"Remove " + item.title}
                                            disabled={busy}
                                            onClick={() => remove(item)}
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ol>
                </section>
            </div>
        </>
    );
}
