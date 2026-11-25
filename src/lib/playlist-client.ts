"use client";

import { createClient } from "./supabase/client";
import { formatMegabytes } from "./file-size";
import {
  parsePlaylist,
  PLAYLIST_BUCKET,
  PLAYLIST_FILE_LIMIT,
  PLAYLIST_ITEM_LIMIT,
  PLAYLIST_TITLE_LIMIT,
  type MediaItem,
  type Playlist,
} from "./playlist";

export type PlaylistPatch = Partial<
  Pick<Playlist, "title" | "items" | "is_public">
>;

export class PlaylistRefreshError extends Error {}

const mediaExtensions = new Map([
  ["mp4", "video/mp4"],
  ["webm", "video/webm"],
  ["mov", "video/quicktime"],
  ["m4v", "video/mp4"],
  ["ogv", "video/ogg"],
  ["mp3", "audio/mpeg"],
  ["wav", "audio/wav"],
  ["m4a", "audio/mp4"],
  ["ogg", "audio/ogg"],
  ["flac", "audio/flac"],
]);

function mediaType(file: File) {
  if (/^(audio|video)\/[a-z0-9.+-]+$/i.test(file.type)) return file.type;
  if (file.type && file.type !== "application/octet-stream") return null;
  return (
    mediaExtensions.get(
      /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? "",
    ) ?? null
  );
}

export async function createPrivatePlaylist(input: string): Promise<Playlist> {
  const title = input.trim();
  if (!title || title.length > PLAYLIST_TITLE_LIMIT)
    throw new Error("Enter a name up to 120 characters.");
  const { data, error } = await createClient()
    .from("playlists")
    .insert({ title })
    .select("id,title,is_public,revision,items")
    .single();
  const playlist = parsePlaylist(data);
  if (error || !playlist)
    throw new Error(
      "Couldn’t confirm creation. Check My playlists before trying again.",
    );
  return playlist;
}

export async function updatePlaylist(
  playlist: Playlist,
  patch: PlaylistPatch,
): Promise<Playlist> {
  const { data, error } = await createClient()
    .from("playlists")
    .update(patch)
    .eq("id", playlist.id)
    .eq("revision", playlist.revision)
    .select("id,title,is_public,revision,items")
    .maybeSingle();
  if (error)
    throw new PlaylistRefreshError(
      "Couldn’t confirm this change. Reload the playlist before retrying.",
    );
  if (!data)
    throw new PlaylistRefreshError(
      "The playlist changed or your access expired. Reload to see the latest version.",
    );
  const updated = parsePlaylist(data);
  if (!updated)
    throw new PlaylistRefreshError("Reload the playlist to see the saved changes.");
  return updated;
}

export function validatePlaylistFiles(
  playlistLength: number,
  files: readonly File[],
): void {
  if (!files.length)
    throw new Error("Choose at least one audio or video file.");
  if (playlistLength + files.length > PLAYLIST_ITEM_LIMIT)
    throw new Error("A playlist can hold up to 250 items.");
  for (const file of files) {
    if (!file.size) throw new Error(`“${file.name}” is empty. Choose another file.`);
    if (file.size > PLAYLIST_FILE_LIMIT) {
      // Show exact MB when rounding would make the file and limit look equal.
      const digits = formatMegabytes(file.size) === formatMegabytes(PLAYLIST_FILE_LIMIT) ? 6 : 1;
      throw new Error(
        `“${file.name}” is ${formatMegabytes(file.size, digits)}. The limit is ${formatMegabytes(PLAYLIST_FILE_LIMIT, digits)} per file. Choose a smaller file.`,
      );
    }
    if (!mediaType(file))
      throw new Error(
        `“${file.name}” has an unsupported file type. Choose an audio or video file.`,
      );
  }
}

export async function appendPlaylistFiles(
  playlist: Playlist,
  files: readonly File[],
): Promise<Playlist> {
  validatePlaylistFiles(playlist.items.length, files);
  const bucket = createClient().storage.from(PLAYLIST_BUCKET);
  const added: MediaItem[] = [];
  try {
    for (const file of files) {
      const id = crypto.randomUUID();
      const title =
        Array.from(file.name.replace(/[\u0000-\u001f\u007f]/g, " ").trim())
          .slice(0, PLAYLIST_TITLE_LIMIT)
          .join("")
          .trimEnd() || "Untitled clip";
      const item = { id, title, path: playlist.id + "/" + id };
      added.push(item);
      const type = mediaType(file);
      const body =
        type && type !== file.type ? file.slice(0, file.size, type) : file;
      const { error } = await bucket.upload(item.path, body, { upsert: false });
      if (error)
        throw new Error(
          `Couldn’t upload “${file.name}”. ${error.message || "Please try again."}`,
        );
    }
    return await updatePlaylist(playlist, {
      items: [...playlist.items, ...added],
    });
  } catch (error) {
    // Storage only allows deleting unreferenced files. A committed playlist
    // update keeps its files even when its response was lost.
    if (added.length) await bucket.remove(added.map((item) => item.path));
    throw error;
  }
}
