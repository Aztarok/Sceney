import assert from "node:assert/strict";
import { test } from "node:test";
import { contentSecurityPolicy } from "../src/lib/security-headers.ts";

test("production allows local playback and playlist streaming from the app", () => {
  const directives = contentSecurityPolicy("test-nonce", false).split("; ");
  assert.ok(directives.includes("media-src 'self' blob:"));
  assert.ok(directives.includes("connect-src 'self'"));
  assert.ok(directives.includes("frame-src 'none'"));
});

test("the browser can contact the configured Supabase project for uploads and playlist edits", () => {
  const origin = "https://example.supabase.co";
  const directives = contentSecurityPolicy("test-nonce", false, origin).split("; ");
  assert.ok(directives.includes(`connect-src 'self' ${origin}`));
  assert.ok(directives.includes("media-src 'self' blob:"));
});
