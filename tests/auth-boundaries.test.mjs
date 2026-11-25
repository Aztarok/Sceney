import assert from "node:assert/strict";
import { test } from "node:test";
import { authDestination } from "../src/lib/auth-redirect.ts";
import { getSiteUrl, getSupabaseConfig } from "../src/lib/supabase/config.ts";

function withEnvironment(values, fn) {
  const original = Object.fromEntries(
    Object.keys(values).map((key) => [key, process.env[key]]),
  );
  try {
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fn();
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("auth callbacks accept the library and recovery destinations, with studio as the fallback", () => {
  assert.equal(authDestination("/reset-password"), "/reset-password");
  assert.equal(authDestination("/playlists"), "/playlists");
  for (const input of [
    null,
    "/studio",
    "/",
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/reset-password?next=//evil.test",
    "%2F%2Fevil.test",
  ]) {
    assert.equal(authDestination(input), "/studio");
  }
});

test("missing config and privileged keys cannot enable a public Supabase client", () => {
  for (const key of [undefined, "", "sb_secret_example", "invalid"]) {
    withEnvironment(
      {
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
      },
      () => {
        assert.equal(getSupabaseConfig(), null);
      },
    );
  }
  const jwt = (role) =>
    `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.test-signature`;
  withEnvironment(
    {
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: jwt("service_role"),
    },
    () => assert.equal(getSupabaseConfig(), null),
  );
  withEnvironment(
    {
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: jwt("anon"),
    },
    () => assert.equal(getSupabaseConfig()?.url, "https://example.supabase.co"),
  );
});

test("valid publishable configuration works while malformed and insecure remote origins fail closed", () => {
  withEnvironment(
    {
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co/",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
    },
    () => {
      assert.deepEqual(getSupabaseConfig(), {
        url: "https://example.supabase.co",
        key: "sb_publishable_example",
      });
    },
  );
  for (const url of [
    undefined,
    "invalid",
    "http://example.test",
    "https://user:pass@example.test",
    "https://example.test/path",
    "https://example.test?redirect=evil",
    "javascript:alert(1)",
  ]) {
    withEnvironment(
      {
        NEXT_PUBLIC_SUPABASE_URL: url,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
      },
      () => assert.equal(getSupabaseConfig(), null),
    );
  }
});

test("production email redirects require a trusted configured site origin", () => {
  withEnvironment(
    { NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: undefined },
    () => assert.equal(getSiteUrl(), null),
  );
  withEnvironment(
    { NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://sceney.example/" },
    () => assert.equal(getSiteUrl(), "https://sceney.example"),
  );
  withEnvironment(
    { NODE_ENV: "development", NEXT_PUBLIC_SITE_URL: undefined },
    () => assert.equal(getSiteUrl(), "http://localhost:3000"),
  );
  withEnvironment({ NEXT_PUBLIC_SITE_URL: "https://sceney.example/path" }, () =>
    assert.equal(getSiteUrl(), null),
  );
});
