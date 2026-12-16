import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";

test("dashboard and session API validate the current user", async (t) => {
  process.env.NODE_ENV = "production";
  process.env.ANYTHINK_API_BASE_URL = "https://provider.invalid";
  process.env.ANYTHINK_ORG_ID = "123";

  // Keep the real fetch for loopback requests only. Next wraps fetch at startup.
  const localFetch = globalThis.fetch;
  const calls = [];
  let upstream;
  t.mock.method(globalThis, "fetch", async (input, init) => {
    const request = new Request(input, init);
    calls.push([request.method, request.url, request.headers.get("authorization")]);
    return upstream.clone();
  });

  const { default: next } = await import("next");
  const app = next({ dev: false, hostname: "127.0.0.1" });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await app.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const active = { first_name: "ExampleUser", is_active: true };

  const cases = [
    ["missing cookie", null, 401],
    ["invalid bearer", Response.json({}, { status: 401, headers: {
      "Content-Type": "application/problem+json",
    } }), 401],
    ["forbidden", new Response(null, { status: 403 }), 401],
    ["inactive account", Response.json({ ...active, is_active: false }), 401],
    ["unexpected success status", Response.json(active, { status: 201 }), 503],
    ["missing active flag", Response.json({ first_name: active.first_name }), 503],
    ["non-JSON success", new Response("OK"), 503],
    ["provider outage", new Response(null, { status: 503 }), 503],
    ["active account", Response.json(active), 200],
  ];

  for (const [name, response, status] of cases) {
    await t.test(name, async () => {
      calls.length = 0;
      upstream = response;
      const options = {
        headers: response ? { cookie: "__Host-applytrack=test-access" } : {},
        redirect: "manual",
      };
      const session = await localFetch(origin + "/api/auth/session", options);
      assert.equal(session.status, status);
      assert.match(session.headers.get("cache-control"), /no-store/);
      const body = await session.json();
      if (status === 200) assert.deepEqual(body, { ok: true });
      else assert.deepEqual(Object.keys(body), ["error"]);

      const page = await localFetch(origin + "/dashboard", options);
      if (status === 401) {
        assert.equal(page.status, 307);
        assert.equal(page.headers.get("location"), "/login");
      }
      const html = await page.text();
      assert.equal(html.includes(active.first_name), status === 200);
      assert.doesNotMatch(html, /test-access/);
      const check = ["GET", "https://provider.invalid/org/123/users/me", "Bearer test-access"];
      assert.deepEqual(calls, response ? [check, check] : []);
    });
  }
});
