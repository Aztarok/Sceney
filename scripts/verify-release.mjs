// Exercise the built app over HTTP. Run `npm run build` first.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import nextEnv from "@next/env";

const root = fileURLToPath(new URL("../", import.meta.url));
nextEnv.loadEnvConfig(root, false);
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
await new Promise((resolve, reject) =>
  probe.close((error) => (error ? reject(error) : resolve())),
);
// NextRequest normalizes loopback URLs to localhost.
const origin = `http://localhost:${port}`;
const callbackOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || origin).origin;
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_PUBLIC_SITE_URL: callbackOrigin,
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  },
);
let output = "";
server.stdout.on("data", (data) => {
  output = (output + data).slice(-4000);
});
server.stderr.on("data", (data) => {
  output = (output + data).slice(-4000);
});
const closed = once(server, "close");
void closed.catch(() => {});

function checkHeaders(response) {
  const csp = response.headers.get("content-security-policy") ?? "";
  const nonce = csp.match(/'nonce-([^']+)'/)?.[1];
  assert.ok(nonce, "a fresh CSP nonce is required");
  assert.ok(!csp.includes("'unsafe-eval'"), "production must not allow eval");
  for (const directive of [
    "media-src 'self' blob:",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ]) {
    assert.ok(csp.split("; ").includes(directive), `missing ${directive}`);
  }
  const connections = csp.split("; ").find((directive) => directive.startsWith("connect-src "));
  assert.ok(connections?.split(" ").includes("'self'"));
  assert.ok(!connections.includes("*"));
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-powered-by"), null);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  return nonce;
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null)
      throw new Error(`Production server exited: ${output}`);
    try {
      const response = await fetch(origin, {
        signal: AbortSignal.timeout(1000),
      });
      await response.body?.cancel();
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      /* The server is still starting. */
    }
    await delay(200);
  }
  assert.ok(ready, `Production server did not become ready: ${output}`);
  const response = await fetch(origin, {
    headers: {
      "x-nonce": "untrusted-client-nonce",
      "content-security-policy": "script-src 'unsafe-inline'",
    },
  });
  assert.equal(response.status, 200);
  const nonce = checkHeaders(response);
  assert.notEqual(nonce, "untrusted-client-nonce");
  const html = await response.text();
  assert.match(html, /href="\/studio"/);
  assert.match(html, /href="\/playlists"/);
  const scripts = [...html.matchAll(/<script\b[^>]*>/g)];
  assert.ok(scripts.length > 0, "Next.js scripts must be rendered");
  for (const [tag] of scripts)
    assert.ok(
      tag.includes(`nonce="${nonce}"`),
      "every script must use the response nonce",
    );

  const second = await fetch(origin);
  assert.notEqual(
    checkHeaders(second),
    nonce,
    "nonces must not be reused across responses",
  );
  await second.body?.cancel();

  for (const [path, expected] of [
    ["/studio", /Upload videos/],
    ["/playlists", /playlist/i],
    ["/login", /name="password"/],
    ["/signup", /name="email"/],
    ["/forgot-password", /name="email"/],
  ]) {
    const page = await fetch(origin + path, { redirect: "manual" });
    assert.equal(page.status, 200, path);
    checkHeaders(page);
    const body = await page.text();
    assert.match(body, expected);
    if (path === "/studio") {
      assert.doesNotMatch(body, /Sign out|<iframe\b/);
      assert.match(body, /type="file"/);
    }
  }
  const callback = await fetch(origin + "/auth/callback?next=https://example.invalid/", { redirect: "manual" });
  assert.equal(callback.status, 307);
  const location = new URL(callback.headers.get("location"), origin);
  assert.equal(location.origin, callbackOrigin);
  assert.equal(location.pathname, "/login");
  checkHeaders(callback);
  await callback.body?.cancel();
  const missing = await fetch(origin + "/missing-release-test");
  assert.equal(missing.status, 404);
  checkHeaders(missing);
  await missing.body?.cancel();
  console.log(
    "Verified guest studio, playlists, account pages, callback redirect, nonce CSP and private cache headers.",
  );
} finally {
  server.kill();
  await closed;
}
