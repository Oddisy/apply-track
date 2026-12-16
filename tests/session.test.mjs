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
    return typeof upstream === "function" ? upstream(request) : upstream.clone();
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
  await t.test("workspace routes reject missing sessions before any provider request", async () => {
    for (const path of ["/applications", "/companies"]) {
      const page = await localFetch(origin + path, { redirect: "manual" });
      assert.equal(page.status, 307);
      assert.equal(page.headers.get("location"), "/login");
    }
    for (const path of ["/api/companies", "/api/applications", "/api/applications/1"]) {
      const api = await localFetch(origin + path);
      assert.equal(api.status, 401);
      assert.match(api.headers.get("cache-control"), /no-store/);
    }
    assert.equal(calls.length, 0);
  });

  await t.test("workspace mutations require CSRF checks before authentication", async () => {
    const headers = { origin, "content-type": "application/json" };
    for (const [method, path] of [
      ["POST", "/api/companies"], ["POST", "/api/applications"],
      ["PUT", "/api/applications/1"], ["DELETE", "/api/applications/1"],
    ]) {
      const send = (extra) => localFetch(origin + path, {
        method, headers: { ...headers, ...extra }, body: "{}",
      });
      assert.equal((await send({})).status, 403);
      assert.equal((await send({ "x-applytrack": "1", origin: "https://other.invalid" })).status, 403);
      assert.equal((await send({ "x-applytrack": "1" })).status, 401);
    }
    assert.equal(calls.length, 0);
  });

  const active = { first_name: "ExampleUser", is_active: true };

  await t.test("application reads validate Anythink calendar timestamps and expanded company IDs", async () => {
    // Reproduce the observed field types without retaining any real account or record values.
    const row = {
      id: 1, owner: "7", company: { id: 2 }, job_title: "Title", status: "Status",
      applied_date: "2024-02-29T00:00:00", follow_up_date: "2024-03-01T00:00:00",
      notes: "", job_url: "",
    };
    const expected = {
      id: 1, company: 2, job_title: row.job_title, status: row.status,
      applied_date: "2024-02-29", follow_up_date: "2024-03-01", notes: "", job_url: "",
    };
    const headers = { cookie: "__Host-applytrack=test-access" };
    const base = origin + "/api/applications";
    const read = (suffix = "") => localFetch(base + suffix, { headers });
    let payload = {
      items: [row], page: 1, page_size: 500, total_pages: 1, total_items: 1, has_next_page: false,
    };
    upstream = (request) => {
      const url = new URL(request.url);
      if (url.pathname.endsWith("/users/me")) return Response.json({ ...active, id: 7 });
      if (url.pathname.endsWith("/items/1")) return Response.json(row);
      return Response.json(payload);
    };
    calls.length = 0;
    const list = await read();
    assert.equal(list.status, 200);
    assert.deepEqual(await list.json(), [expected]);
    assert.deepEqual(Object.fromEntries(new URL(calls.at(-1)[1]).searchParams), {
      owner: "7", page: "1", pageSize: "500", sortBy: "id", sortDirection: "desc",
    });
    assert.deepEqual(await (await read("/1")).json(), expected);

    for (const key of ["data", "items"]) {
      payload = { [key]: [], page: 1, page_size: 500, total_pages: 0 };
      assert.deepEqual(await (await read()).json(), []);
    }
    payload = { items: [{ ...row, applied_date: "2024-02-29", follow_up_date: null }], page: 1, total_pages: 1 };
    assert.deepEqual(await (await read()).json(), [{ ...expected, follow_up_date: null }]);
    for (const invalid of ["2025-02-29T00:00:00", "2024-03-01T25:00:00", "2024-03-01junk"]) {
      payload.items = [{ ...row, applied_date: invalid }];
      assert.equal((await read()).status, 502);
    }
    payload.items = [{ ...row, owner: "8" }];
    assert.equal((await read()).status, 403);
  });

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
