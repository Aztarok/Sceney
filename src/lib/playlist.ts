export const PLAYLIST_BUCKET = "playlist-media";
export const PLAYLIST_TITLE_LIMIT = 120;
export const PLAYLIST_ITEM_LIMIT = 250;
export const PLAYLIST_FILE_LIMIT = 50 * 1024 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function isPlaylistId(value: unknown): value is string {
  return typeof value === "string" && uuid.test(value);
}

export type MediaItem = { id: string; title: string; path: string };
export type LinkItem = { id: string; title: string; url: string };
export type PlaylistItem = MediaItem | LinkItem;
export type Playlist = {
  id: string;
  title: string;
  is_public: boolean;
  revision: number;
  items: PlaylistItem[];
};

export function playlistUrl(input: string) {
  try {
    const url = new URL(input.trim());
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      url.href.length <= 4096
    )
      return url.href;
  } catch {
    // Incomplete or relative URL.
  }
  return null;
}

function validItem(playlistId: string, item: unknown): item is PlaylistItem {
  if (
    !item ||
    typeof item !== "object" ||
    !("id" in item) ||
    !isPlaylistId(item.id) ||
    !("title" in item) ||
    typeof item.title !== "string"
  )
    return false;
  if ("path" in item)
    return !("url" in item) && item.path === playlistId + "/" + item.id;
  return (
    "url" in item &&
    typeof item.url === "string" &&
    playlistUrl(item.url) !== null
  );
}

export function parsePlaylist(row: unknown): Playlist | null {
  if (
    !row ||
    typeof row !== "object" ||
    !("id" in row) ||
    !isPlaylistId(row.id) ||
    !("title" in row) ||
    typeof row.title !== "string" ||
    !("is_public" in row) ||
    typeof row.is_public !== "boolean" ||
    !("revision" in row) ||
    typeof row.revision !== "number" ||
    !("items" in row) ||
    !Array.isArray(row.items)
  )
    return null;
  const { id, title, is_public, revision, items } = row;
  if (
    !items.every((item: unknown): item is PlaylistItem => validItem(id, item))
  )
    return null;
  return { id, title, is_public, revision, items };
}
