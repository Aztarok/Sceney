import { isPlaylistId, PLAYLIST_BUCKET } from "@/lib/playlist";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const noStore = { "Cache-Control": "private, no-store" };

// Sign on the server so every new playback or seek checks the current Storage
// policy. Relay the byte range without buffering the file or exposing the token.
export async function GET(
  request: Request,
  {
    params,
  }: {
    params: Promise<{ id: string; itemId: string }>;
  },
) {
  const { id, itemId } = await params;
  if (!isPlaylistId(id) || !isPlaylistId(itemId))
    return new Response(null, { status: 404, headers: noStore });
  if (!getSupabaseConfig())
    return new Response(null, { status: 503, headers: noStore });
  const client = await createClient();
  const { data, error } = await client.storage
    .from(PLAYLIST_BUCKET)
    .createSignedUrl(id + "/" + itemId, 60);
  if (error || !data)
    return new Response(null, { status: 404, headers: noStore });
  const headers = new Headers();
  const range = request.headers.get("range");
  if (range) headers.set("Range", range);
  const upstream = await fetch(data.signedUrl, {
    headers,
    signal: request.signal,
    cache: "no-store",
    redirect: "error",
  });
  const responseHeaders = new Headers(noStore);
  if (upstream.status === 416) {
    const size = upstream.headers.get("content-range");
    if (size) responseHeaders.set("Content-Range", size);
    await upstream.body?.cancel();
    return new Response(null, { status: 416, headers: responseHeaders });
  }
  const type = upstream.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();
  if (!upstream.ok || !type || !/^(audio|video)\/[a-z0-9.+-]+$/.test(type)) {
    await upstream.body?.cancel();
    return new Response(null, {
      status: upstream.ok ? 415 : 502,
      headers: responseHeaders,
    });
  }
  responseHeaders.set("Content-Type", type);
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  responseHeaders.set("Content-Security-Policy", "default-src 'none'; sandbox");
  for (const name of ["accept-ranges", "content-length", "content-range"]) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
