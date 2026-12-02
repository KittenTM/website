import { describe, expect, it, spyOn } from "bun:test";
import worker from "../src/index";
import { purgeExpiredGuestbookIpAddresses } from "../src/worker/guestbook/route";
import type {
  D1Database,
  D1PreparedStatement,
  Env,
} from "../src/worker/types";

interface MockDatabaseState {
  queries: string[];
  bindings: unknown[][];
  readCount: number;
  writeCount: number;
  ownerWriteCount: number;
  ownerName: string | null;
  ipCleanupCount: number;
  rateLimitKeys: string[];
}

function createEnv(
  entries: unknown[] = [],
  failure?: "read" | "write",
  duplicateFound = false,
  ownerWriteAllowed = false,
  recoveryCodeExists = false,
  rateLimitAllowed = true,
  lockedOwnerName: string | null = null,
  ipOwnershipAllowed = false,
  parentEntryExists = true,
) {
  const state: MockDatabaseState = {
    queries: [],
    bindings: [],
    readCount: 0,
    writeCount: 0,
    ownerWriteCount: 0,
    ownerName: lockedOwnerName,
    ipCleanupCount: 0,
    rateLimitKeys: [],
  };
  const database: D1Database = {
    prepare(query) {
      state.queries.push(query);
      let boundValues: unknown[] = [];
      const statement: D1PreparedStatement = {
        bind(...values) {
          boundValues = values;
          state.bindings.push(values);
          return statement;
        },
        async all<T>() {
          state.readCount += 1;
          if (failure === "read") {
            throw new Error("D1 read failed.");
          }
          const normalizedQuery = query.trimStart().toUpperCase();
          if (normalizedQuery.startsWith("SELECT COUNT(*) AS TOTAL")) {
            const total = entries.filter(
              (entry) =>
                typeof entry === "object" &&
                entry !== null &&
                (entry as Record<string, unknown>).parentId == null,
            ).length;
            return { results: [{ total }] as T[], success: true };
          }
          if (normalizedQuery.startsWith("SELECT COALESCE(")) {
            const name = state.ownerName ?? (recoveryCodeExists ? "Owner" : null);
            return { results: [{ name }] as T[], success: true };
          }
          if (normalizedQuery.startsWith("WITH RECURSIVE MESSAGE_TREE")) {
            const [pageSize, offset] = boundValues;
            const roots = entries.filter(
              (entry) =>
                typeof entry === "object" &&
                entry !== null &&
                (entry as Record<string, unknown>).parentId == null,
            );
            const pageRoots =
              typeof pageSize === "number" && typeof offset === "number"
                ? roots.slice(offset, offset + pageSize)
                : roots;
            const includedIds = new Set(
              pageRoots.map((entry) => (entry as Record<string, unknown>).id),
            );
            let addedEntry = true;
            while (addedEntry) {
              addedEntry = false;
              for (const entry of entries) {
                if (typeof entry !== "object" || entry === null) continue;
                const row = entry as Record<string, unknown>;
                if (
                  typeof row.parentId === "number" &&
                  includedIds.has(row.parentId) &&
                  typeof row.id === "number" &&
                  !includedIds.has(row.id)
                ) {
                  includedIds.add(row.id);
                  addedEntry = true;
                }
              }
            }
            const results = entries
              .filter(
                (entry) =>
                  typeof entry === "object" &&
                  entry !== null &&
                  includedIds.has((entry as Record<string, unknown>).id),
              )
              .map((entry) => ({
                ...(entry as Record<string, unknown>),
                parentId:
                  (entry as Record<string, unknown>).parentId ?? null,
              }));
            return { results: results as T[], success: true };
          }
          if (normalizedQuery.startsWith("SELECT NAME, OWNER_TOKEN_HASH")) {
            const results =
              ownerWriteAllowed || ipOwnershipAllowed
                ? [
                    {
                      name: state.ownerName ?? "Kai",
                      ownerTokenHash: ownerWriteAllowed
                        ? boundValues[1]
                        : null,
                    },
                  ]
                : [];
            return { results: results as T[], success: true };
          }
          if (normalizedQuery.startsWith("SELECT ID")) {
            const results = normalizedQuery.includes("WHERE ID = ? LIMIT 1")
              ? parentEntryExists
                ? [{ id: boundValues[0] }]
                : []
              : normalizedQuery.includes("OWNER_TOKEN_HASH")
                ? recoveryCodeExists
                  ? [{ id: 1 }]
                  : []
                : duplicateFound
                  ? [{ id: 1 }]
                  : [];
            return { results: results as T[], success: true };
          }
          if (
            normalizedQuery.startsWith("UPDATE ") ||
            normalizedQuery.startsWith("DELETE ")
          ) {
            state.writeCount += 1;
            if (failure === "write") {
              return { results: [] as T[], success: false };
            }
            const results =
              ownerWriteAllowed || ipOwnershipAllowed ? [{ id: 1 }] : [];
            return { results: results as T[], success: true };
          }
          return { results: [] as T[], success: true };
        },
        async run() {
          if (
            query.trim().replace(/\s+/g, " ").toUpperCase().startsWith(
              "UPDATE GUESTBOOK_MESSAGES SET IP_ADDRESS = NULL",
            )
          ) {
            state.ipCleanupCount += 1;
            return { success: failure !== "write" };
          }
          if (
            query.trimStart().toUpperCase().startsWith(
              "INSERT OR IGNORE INTO GUESTBOOK_OWNERS",
            )
          ) {
            state.ownerWriteCount += 1;
            if (failure === "write") return { success: false };
            if (state.ownerName === null) {
              state.ownerName = String(boundValues[1]);
            }
            return { success: true };
          }
          state.writeCount += 1;
          if (failure === "write") return { success: false };
          return { success: true };
        },
      };
      return statement;
    },
  };

  const env: Env = {
    ASSETS: {
      fetch: async () => new Response("asset"),
    },
    GUESTBOOK_DB: database,
    GUESTBOOK_RATE_LIMITER: {
      async limit({ key }) {
        state.rateLimitKeys.push(key);
        return { success: rateLimitAllowed };
      },
    },
  };
  return { env, state };
}

function guestbookRequest(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  payload?: unknown,
  headers: HeadersInit = {},
  path = "/api/guestbook",
): Request {
  const hasBody = method === "POST" || method === "PATCH";
  return new Request(`https://example.com${path}`, {
    method,
    headers:
      hasBody
        ? { "Content-Type": "application/json", ...headers }
        : headers,
    body: hasBody ? JSON.stringify(payload) : undefined,
  });
}

describe("guestbook API", () => {
  it("returns recent entries from D1", async () => {
    const entries = [
      {
        id: 2,
        parentId: null,
        name: "Visitor",
        message: "Hello!",
        createdAt: "2026-12-02T10:00:00.000Z",
        canManage: false,
        replies: [],
      },
    ];
    const { env, state } = createEnv(entries);

    const response = await worker.fetch(guestbookRequest("GET"), env);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      entries,
      ownerName: null,
      pagination: { page: 1, pageSize: 50, total: 1, totalPages: 1 },
    });
    expect(state.readCount).toBe(2);
    expect(state.bindings).toEqual([[50, 0, null, null]]);
  });

  it("uses the D1 binding name configured in Wrangler", async () => {
    const entries = [
      {
        id: 1,
        parentId: null,
        name: "Configured visitor",
        message: "Hello",
        createdAt: "2026-12-02T10:00:00.000Z",
        canManage: false,
        replies: [],
      },
    ];
    const { env } = createEnv(entries);
    env.website_db = env.GUESTBOOK_DB;
    delete env.GUESTBOOK_DB;

    const response = await worker.fetch(guestbookRequest("GET"), env);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      entries,
      ownerName: null,
      pagination: { page: 1, pageSize: 50, total: 1, totalPages: 1 },
    });
  });

  it("returns the locked owner name only to its cookie holder", async () => {
    const token = "d".repeat(64);
    const entries = [
      {
        id: 1,
        name: "Kai",
        message: "Hello",
        createdAt: "2026-12-02T10:00:00.000Z",
        canManage: true,
      },
    ];
    const { env } = createEnv(entries, undefined, false, false, false, true, "Kai");

    const response = await worker.fetch(
      guestbookRequest("GET", undefined, { Cookie: `guestbook_owner=${token}` }),
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ownerName: "Kai" });
  });

  it("returns the requested message page and total page count", async () => {
    const entries = [
      {
        id: 3,
        parentId: null,
        name: "Latest",
        message: "Page two",
        createdAt: "2026-12-02T10:00:00.000Z",
        canManage: false,
        replies: [],
      },
      {
        id: 2,
        parentId: null,
        name: "Earlier",
        message: "Page one",
        createdAt: "2026-12-01T10:00:00.000Z",
        canManage: false,
        replies: [],
      },
    ];
    const { env, state } = createEnv(entries);

    const response = await worker.fetch(
      guestbookRequest("GET", undefined, {}, "/api/guestbook?page=2&pageSize=1"),
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      entries: [entries[1]],
      ownerName: null,
      pagination: { page: 2, pageSize: 1, total: 2, totalPages: 2 },
    });
    expect(state.bindings).toEqual([[1, 1, null, null]]);
  });

  it("returns nested replies with their paginated root messages", async () => {
    const entries = [
      {
        id: 1,
        parentId: null,
        name: "Original",
        message: "Root",
        createdAt: "2026-12-02T10:00:00.000Z",
        canManage: false,
      },
      {
        id: 2,
        parentId: 1,
        name: "Reply",
        message: "Child",
        createdAt: "2026-12-02T10:01:00.000Z",
        canManage: true,
      },
      {
        id: 3,
        parentId: 2,
        name: "Nested reply",
        message: "Grandchild",
        createdAt: "2026-12-02T10:02:00.000Z",
        canManage: false,
      },
    ];
    const { env } = createEnv(entries);

    const response = await worker.fetch(guestbookRequest("GET"), env);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      entries: [
        {
          id: 1,
          parentId: null,
          replies: [
            {
              id: 2,
              parentId: 1,
              replies: [{ id: 3, parentId: 2, replies: [] }],
            },
          ],
        },
      ],
      pagination: { total: 1, totalPages: 1 },
    });
  });

  it("marks posts from the current IP as manageable", async () => {
    const clientIp = "203.0.113.15";
    const entries = [
      {
        id: 1,
        name: "Neighbor",
        message: "Hello",
        createdAt: "2026-12-02T10:00:00.000Z",
        canManage: true,
      },
    ];
    const { env, state } = createEnv(entries);

    const response = await worker.fetch(
      guestbookRequest(
        "GET",
        undefined,
        { "CF-Connecting-IP": clientIp },
      ),
      env,
    );

    expect(response.status).toBe(200);
    expect(state.bindings[0]).toEqual([50, 0, null, clientIp]);
    expect(state.queries[1]).toContain("ip_address = ?");
  });

  it("rejects invalid pagination parameters", async () => {
    const { env, state } = createEnv();

    const response = await worker.fetch(
      guestbookRequest("GET", undefined, {}, "/api/guestbook?page=0"),
      env,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_pagination" });
    expect(state.readCount).toBe(0);
  });

  it("trims and inserts a valid message using bound SQL parameters", async () => {
    const { env, state } = createEnv();

    const response = await worker.fetch(
      guestbookRequest("POST", { name: "  Kai  ", message: "  Hello there!  " }),
      env,
    );

    expect(response.status).toBe(201);
    expect(state.writeCount).toBe(1);
    expect(state.ownerName).toBe("Kai");
    expect(state.bindings[0]).toEqual(["Kai", "Hello there!"]);
    expect(state.bindings[3][0]).toBe("Kai");
    expect(state.bindings[3][1]).toBe("Hello there!");
    expect(state.bindings[3][2]).toMatch(/^[a-f0-9]{64}$/);
    expect(state.queries[3]).not.toContain("Kai");
    const cookie = response.headers.get("Set-Cookie");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Strict");
    const payload = await response.json();
    expect(payload.recoveryCode).toMatch(/^[a-f0-9]{64}$/);
    expect(state.rateLimitKeys).toEqual(["local-development"]);
  });

  it("stores the Cloudflare client IP with a new post", async () => {
    const clientIp = "203.0.113.20";
    const { env, state } = createEnv();

    const response = await worker.fetch(
      guestbookRequest(
        "POST",
        { name: "Kai", message: "Hello from this address" },
        { "CF-Connecting-IP": clientIp },
      ),
      env,
    );

    expect(response.status).toBe(201);
    expect(state.bindings[3]).toEqual([
      "Kai",
      "Hello from this address",
      expect.stringMatching(/^[a-f0-9]{64}$/),
      clientIp,
      null,
    ]);
  });

  it("creates replies only for existing parent messages", async () => {
    const { env, state } = createEnv();

    const response = await worker.fetch(
      guestbookRequest("POST", {
        name: "Kai",
        message: "A reply",
        parentId: 12,
      }),
      env,
    );

    expect(response.status).toBe(201);
    const insertIndex = state.queries.findIndex((query) =>
      query.includes("INSERT INTO guestbook_messages"),
    );
    expect(state.bindings[insertIndex]).toEqual([
      "Kai",
      "A reply",
      expect.stringMatching(/^[a-f0-9]{64}$/),
      null,
      12,
    ]);
  });

  it("rejects malformed parent IDs", async () => {
    const { env, state } = createEnv();

    const response = await worker.fetch(
      guestbookRequest("POST", {
        name: "Kai",
        message: "A reply",
        parentId: "12",
      }),
      env,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_parent" });
    expect(state.writeCount).toBe(0);
  });

  it("rejects replies to messages that do not exist", async () => {
    const { env, state } = createEnv(
      [],
      undefined,
      false,
      false,
      false,
      true,
      null,
      false,
      false,
    );

    const response = await worker.fetch(
      guestbookRequest("POST", {
        name: "Kai",
        message: "A reply",
        parentId: 12,
      }),
      env,
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "parent_not_found" });
    expect(state.writeCount).toBe(0);
  });

  it("rejects a changed name on a subsequent post", async () => {
    const token = "e".repeat(64);
    const { env, state } = createEnv(
      [],
      undefined,
      false,
      false,
      false,
      true,
      "Kai",
    );

    const response = await worker.fetch(
      guestbookRequest(
        "POST",
        { name: "Different name", message: "Another note" },
        { Cookie: `guestbook_owner=${token}` },
      ),
      env,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "name_unchangeable" });
    expect(state.writeCount).toBe(0);
    expect(state.ownerWriteCount).toBe(0);
  });

  it("rejects invalid messages without writing to D1", async () => {
    const { env, state } = createEnv();

    const response = await worker.fetch(
      guestbookRequest("POST", { name: " ", message: "hello" }),
      env,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_name" });
    expect(state.writeCount).toBe(0);
  });

  it("enforces the name and message length limits", async () => {
    const { env, state } = createEnv();

    const longNameResponse = await worker.fetch(
      guestbookRequest("POST", {
        name: "n".repeat(41),
        message: "Hello",
      }),
      env,
    );
    const longMessageResponse = await worker.fetch(
      guestbookRequest("POST", {
        name: "Visitor",
        message: "m".repeat(501),
      }),
      env,
    );

    expect(longNameResponse.status).toBe(400);
    expect(await longNameResponse.json()).toEqual({ error: "invalid_name" });
    expect(longMessageResponse.status).toBe(400);
    expect(await longMessageResponse.json()).toEqual({
      error: "invalid_message",
    });
    expect(state.writeCount).toBe(0);
  });

  it("rejects profanity and links without disclosing the filter reason", async () => {
    const { env, state } = createEnv();
    const messages = [
      "This is shit.",
      "Visit https://example.com",
      "Click [here](https://example.com)",
    ];

    for (const message of messages) {
      const response = await worker.fetch(
        guestbookRequest("POST", { name: "Visitor", message }),
        env,
      );

      expect(response.status).toBe(422);
      expect(await response.json()).toEqual({ error: "message_rejected" });
    }

    expect(state.readCount).toBe(0);
    expect(state.writeCount).toBe(0);
  });

  it("rejects a recent duplicate submission", async () => {
    const { env, state } = createEnv([], undefined, true);

    const response = await worker.fetch(
      guestbookRequest("POST", { name: "Visitor", message: "Same message" }),
      env,
    );

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: "message_rejected" });
    expect(state.writeCount).toBe(0);
  });

  it("limits writes using the transient Cloudflare client IP key", async () => {
    const { env, state } = createEnv([], undefined, false, false, false, false);

    const response = await worker.fetch(
      guestbookRequest(
        "POST",
        { name: "Visitor", message: "Hello" },
        { "CF-Connecting-IP": "203.0.113.10" },
      ),
      env,
    );

    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: "rate_limited" });
    expect(state.rateLimitKeys).toEqual(["203.0.113.10"]);
    expect(state.writeCount).toBe(0);
  });

  it("requires JSON for submissions", async () => {
    const { env, state } = createEnv();

    const response = await worker.fetch(
      guestbookRequest(
        "POST",
        { name: "Visitor", message: "Hello" },
        { "Content-Type": "text/plain" },
      ),
      env,
    );

    expect(response.status).toBe(415);
    expect(await response.json()).toEqual({ error: "json_required" });
    expect(state.writeCount).toBe(0);
  });

  it("reports D1 read failures instead of returning empty entries", async () => {
    const { env } = createEnv([], "read");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});

    try {
      const response = await worker.fetch(guestbookRequest("GET"), env);

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "guestbook_read_failed" });
      expect(errorSpy).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("reports failed D1 writes", async () => {
    const { env } = createEnv([], "write");
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});

    try {
      const response = await worker.fetch(
        guestbookRequest("POST", { name: "Visitor", message: "Hello" }),
        env,
      );

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "guestbook_write_failed" });
      expect(errorSpy).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("only updates an entry when its owner cookie matches", async () => {
    const { env, state } = createEnv([], undefined, false, true, false, true, "Updated");
    const response = await worker.fetch(
      guestbookRequest(
        "PATCH",
        { name: "Updated", message: "Updated message" },
        { Cookie: "guestbook_owner=" + "a".repeat(64) },
        "/api/guestbook/1",
      ),
      env,
    );

    expect(response.status).toBe(200);
    expect(state.queries.at(-1)).toContain(
      "owner_token_hash = ?",
    );
    expect(state.bindings.at(-1)?.[3]).toMatch(/^[a-f0-9]{64}$/);
  });

  it("allows a matching IP to update a post without an owner cookie", async () => {
    const clientIp = "203.0.113.25";
    const { env, state } = createEnv(
      [],
      undefined,
      false,
      false,
      false,
      true,
      null,
      true,
    );

    const response = await worker.fetch(
      guestbookRequest(
        "PATCH",
        { name: "Kai", message: "Updated from the same IP" },
        { "CF-Connecting-IP": clientIp },
        "/api/guestbook/1",
      ),
      env,
    );

    expect(response.status).toBe(200);
    expect(state.queries.at(-1)).toContain("ip_address = ?");
    expect(state.bindings.at(-1)?.[4]).toBe(clientIp);
  });

  it("rejects changing the name while editing an owned message", async () => {
    const token = "f".repeat(64);
    const { env, state } = createEnv([], undefined, false, true, false, true, "Kai");

    const response = await worker.fetch(
      guestbookRequest(
        "PATCH",
        { name: "Different name", message: "Updated message" },
        { Cookie: `guestbook_owner=${token}` },
        "/api/guestbook/1",
      ),
      env,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "name_unchangeable" });
    expect(state.writeCount).toBe(0);
  });

  it("does not allow edits without the owner cookie", async () => {
    const { env, state } = createEnv([], undefined, false, true);
    const response = await worker.fetch(
      guestbookRequest(
        "PATCH",
        { name: "Updated", message: "Updated message" },
        {},
        "/api/guestbook/1",
      ),
      env,
    );

    expect(response.status).toBe(404);
    expect(state.writeCount).toBe(0);
  });

  it("claims ownership only for a valid recovery code", async () => {
    const { env, state } = createEnv([], undefined, false, false, true);
    const recoveryCode = "b".repeat(64);
    const response = await worker.fetch(
      guestbookRequest("POST", { recoveryCode }, {}, "/api/guestbook/recover"),
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Set-Cookie")).toContain(
      `guestbook_owner=${recoveryCode}`,
    );
    expect(state.bindings[0]?.[0]).not.toBe(recoveryCode);
    expect(state.rateLimitKeys).toEqual(["local-development"]);
  });

  it("deletes only an entry owned by the cookie holder", async () => {
    const { env, state } = createEnv([], undefined, false, true, false, true, "Kai");
    const response = await worker.fetch(
      guestbookRequest(
        "DELETE",
        undefined,
        { Cookie: "guestbook_owner=" + "c".repeat(64) },
        "/api/guestbook/1",
      ),
      env,
    );

    expect(response.status).toBe(200);
    expect(state.queries.at(-1)).toContain(
      "owner_token_hash = ?",
    );
  });

  it("allows a matching IP to delete a post without an owner cookie", async () => {
    const clientIp = "203.0.113.30";
    const { env, state } = createEnv(
      [],
      undefined,
      false,
      false,
      false,
      true,
      null,
      true,
    );

    const response = await worker.fetch(
      guestbookRequest(
        "DELETE",
        undefined,
        { "CF-Connecting-IP": clientIp },
        "/api/guestbook/1",
      ),
      env,
    );

    expect(response.status).toBe(200);
    expect(state.queries.at(-1)).toContain("ip_address = ?");
    expect(state.bindings.at(-1)?.[2]).toBe(clientIp);
  });

  it("expires stored IPs after 30 days", async () => {
    const { env, state } = createEnv();

    await purgeExpiredGuestbookIpAddresses(env);

    expect(state.ipCleanupCount).toBe(1);
    expect(state.queries[0]).toContain("'-30 days'");
  });

  it("reports an unavailable database instead of returning fake entries", async () => {
    const env: Env = {
      ASSETS: { fetch: async () => new Response("asset") },
    };

    const response = await worker.fetch(guestbookRequest("GET"), env);

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "database_unavailable" });
  });
});
