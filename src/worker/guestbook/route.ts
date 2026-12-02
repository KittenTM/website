import { LinkifyIt } from "linkify-it";
import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from "obscenity";
import type { Env } from "../types";
import {
  MAX_GUESTBOOK_ENTRIES,
  MAX_GUESTBOOK_MESSAGE_LENGTH,
  MAX_GUESTBOOK_NAME_LENGTH,
} from "../../guestbook/constants";

const JSON_HEADERS = { "Cache-Control": "no-store" };
const OWNER_COOKIE_NAME = "guestbook_owner";
const OWNER_TOKEN_PATTERN = /^[a-f0-9]{64}$/i;
const OWNER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const IP_ADDRESS_RETENTION_DAYS = 30;
const profanityFilter = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});
const linkifier = new LinkifyIt({ fuzzyLink: true, fuzzyEmail: false });

interface GuestbookEntry {
  id: number;
  parentId: number | null;
  name: string;
  message: string;
  createdAt: string;
  canManage: number;
}

interface GuestbookEntryNode extends Omit<GuestbookEntry, "canManage"> {
  canManage: boolean;
  replies: GuestbookEntryNode[];
}

interface GuestbookCount {
  total: number;
}

interface PaginationRequest {
  page: number;
  pageSize: number;
}

function jsonResponse(
  value: unknown,
  status = 200,
  setCookie?: string,
): Response {
  const headers = new Headers(JSON_HEADERS);
  if (setCookie) headers.set("Set-Cookie", setCookie);
  return Response.json(value, { status, headers });
}

function errorResponse(error: string, status: number): Response {
  return jsonResponse({ error }, status);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getGuestbookDatabase(env: Env) {
  return env.GUESTBOOK_DB ?? env.website_db;
}

function getPaginationRequest(request: Request): PaginationRequest | null {
  const searchParams = new URL(request.url).searchParams;

  function parsePositiveInteger(value: string | null, fallback: number) {
    if (value === null) return fallback;
    if (!/^[1-9]\d*$/.test(value)) return null;
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }

  const page = parsePositiveInteger(searchParams.get("page"), 1);
  const pageSize = parsePositiveInteger(
    searchParams.get("pageSize"),
    MAX_GUESTBOOK_ENTRIES,
  );
  if (
    page === null ||
    pageSize === null ||
    pageSize > MAX_GUESTBOOK_ENTRIES ||
    page > Math.floor(Number.MAX_SAFE_INTEGER / pageSize)
  ) {
    return null;
  }
  return { page, pageSize };
}

function containsFilteredContent(name: string, message: string): boolean {
  return (
    profanityFilter.hasMatch(name) ||
    profanityFilter.hasMatch(message) ||
    linkifier.test(name) ||
    linkifier.test(message)
  );
}

function getOwnerToken(request: Request): string | null {
  const cookieHeader = request.headers.get("Cookie");
  if (!cookieHeader) return null;

  for (const cookie of cookieHeader.split(";")) {
    const separator = cookie.indexOf("=");
    if (separator < 0 || cookie.slice(0, separator).trim() !== OWNER_COOKIE_NAME) {
      continue;
    }

    const token = cookie.slice(separator + 1).trim();
    return OWNER_TOKEN_PATTERN.test(token) ? token.toLowerCase() : null;
  }
  return null;
}

function getClientIp(request: Request): string | null {
  const ipAddress = request.headers.get("CF-Connecting-IP")?.trim();
  if (!ipAddress || ipAddress.length > 45 || /[\s,]/.test(ipAddress)) {
    return null;
  }
  return ipAddress;
}

function createOwnerToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashOwnerToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function getOwnerName(
  database: NonNullable<ReturnType<typeof getGuestbookDatabase>>,
  tokenHash: string,
): Promise<string | null> {
  const result = await database
    .prepare(
      `SELECT COALESCE(
         (SELECT display_name
          FROM guestbook_owners
          WHERE owner_token_hash = ?),
         (SELECT name
          FROM guestbook_messages
          WHERE owner_token_hash = ?
          ORDER BY id ASC
          LIMIT 1)
       ) AS name`,
    )
    .bind(tokenHash, tokenHash)
    .all<{ name: string | null }>();
  if (!result.success) {
    throw new Error("D1 could not load the guestbook owner name.");
  }
  return result.results[0]?.name ?? null;
}

async function persistOwnerName(
  database: NonNullable<ReturnType<typeof getGuestbookDatabase>>,
  tokenHash: string,
  name: string,
): Promise<string> {
  const result = await database
    .prepare(
      `INSERT OR IGNORE INTO guestbook_owners (owner_token_hash, display_name)
       VALUES (?, ?)`,
    )
    .bind(tokenHash, name)
    .run();
  if (!result.success) {
    throw new Error("D1 did not save the guestbook owner name successfully.");
  }

  const ownerName = await getOwnerName(database, tokenHash);
  if (ownerName === null) {
    throw new Error("D1 did not return the saved guestbook owner name.");
  }
  return ownerName;
}

function ownerCookie(request: Request, token: string): string {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${OWNER_COOKIE_NAME}=${token}; Max-Age=${OWNER_COOKIE_MAX_AGE}; Path=/; HttpOnly; SameSite=Strict${secure}`;
}

export async function purgeExpiredGuestbookIpAddresses(env: Env): Promise<void> {
  const database = getGuestbookDatabase(env);
  if (!database) {
    throw new Error("Cannot expire guestbook IP addresses without a D1 binding.");
  }

  const result = await database
    .prepare(
      `UPDATE guestbook_messages
       SET ip_address = NULL
       WHERE ip_address IS NOT NULL
         AND created_at < strftime(
           '%Y-%m-%dT%H:%M:%fZ', 'now', '-${IP_ADDRESS_RETENTION_DAYS} days'
         )`,
    )
    .run();
  if (!result.success) {
    throw new Error("D1 did not expire guestbook IP addresses successfully.");
  }
}

async function checkRateLimit(request: Request, env: Env): Promise<Response | null> {
  if (!env.GUESTBOOK_RATE_LIMITER) {
    console.error("Guestbook rate limiter is not configured.");
    return errorResponse("rate_limiter_unavailable", 503);
  }

  const key = getClientIp(request) ?? "local-development";
  try {
    const result = await env.GUESTBOOK_RATE_LIMITER.limit({ key });
    return result.success ? null : errorResponse("rate_limited", 429);
  } catch (error) {
    console.error("Unable to check the guestbook rate limit.", error);
    return errorResponse("rate_limit_unavailable", 503);
  }
}

async function hasRecentDuplicate(
  database: NonNullable<ReturnType<typeof getGuestbookDatabase>>,
  name: string,
  message: string,
  excludedId?: number,
): Promise<boolean> {
  const excludeClause = excludedId === undefined ? "" : "AND id != ?";
  const values: unknown[] = [name, message];
  if (excludedId !== undefined) values.push(excludedId);

  const result = await database
    .prepare(
      `SELECT id
       FROM guestbook_messages
       WHERE name COLLATE NOCASE = ?
         AND message COLLATE NOCASE = ?
         AND created_at >= strftime(
           '%Y-%m-%dT%H:%M:%fZ', 'now', '-10 minutes'
         )
         ${excludeClause}
       LIMIT 1`,
    )
    .bind(...values)
    .all<{ id: number }>();
  if (!result.success) {
    throw new Error("D1 could not check for a recent duplicate message.");
  }
  return result.results.length > 0;
}

export async function getGuestbookEntries(
  request: Request,
  env: Env,
): Promise<Response> {
  const database = getGuestbookDatabase(env);
  if (!database) {
    return errorResponse("database_unavailable", 503);
  }

  const paginationRequest = getPaginationRequest(request);
  if (!paginationRequest) {
    return errorResponse("invalid_pagination", 400);
  }

  try {
    const countResult = await database
      .prepare(
        "SELECT COUNT(*) AS total FROM guestbook_messages WHERE parent_id IS NULL",
      )
      .all<GuestbookCount>();
    if (!countResult.success) {
      throw new Error("D1 did not count guestbook entries successfully.");
    }
    const total = countResult.results[0]?.total;
    if (typeof total !== "number" || !Number.isSafeInteger(total) || total < 0) {
      throw new Error("D1 returned an invalid guestbook entry count.");
    }
    const totalPages = Math.ceil(total / paginationRequest.pageSize);
    const page = Math.min(
      paginationRequest.page,
      Math.max(totalPages, 1),
    );
    const offset = (page - 1) * paginationRequest.pageSize;
    const token = getOwnerToken(request);
    const tokenHash = token ? await hashOwnerToken(token) : null;
    const clientIp = getClientIp(request);
    const ownerName = tokenHash
      ? await getOwnerName(database, tokenHash)
      : null;
    const result = await database
      .prepare(
        `WITH RECURSIVE message_tree AS (
           SELECT root.id, root.parent_id, root.name, root.message,
                  root.created_at, root.owner_token_hash, root.ip_address
           FROM (
             SELECT id, parent_id, name, message, created_at,
                    owner_token_hash, ip_address
             FROM guestbook_messages
             WHERE parent_id IS NULL
             ORDER BY id DESC
             LIMIT ? OFFSET ?
           ) AS root
           UNION ALL
           SELECT child.id, child.parent_id, child.name, child.message,
                  child.created_at, child.owner_token_hash, child.ip_address
           FROM guestbook_messages AS child
           INNER JOIN message_tree AS parent ON child.parent_id = parent.id
         )
         SELECT id, parent_id AS parentId, name, message,
                created_at AS createdAt,
                CASE
                  WHEN owner_token_hash = ?
                    OR (ip_address = ?
                      AND ip_address IS NOT NULL
                      AND created_at >= strftime(
                        '%Y-%m-%dT%H:%M:%fZ',
                        'now',
                        '-${IP_ADDRESS_RETENTION_DAYS} days'
                      ))
                  THEN 1
                  ELSE 0
                END AS canManage
         FROM message_tree
         ORDER BY id DESC`,
      )
      .bind(
        paginationRequest.pageSize,
        offset,
        tokenHash,
        clientIp,
      )
      .all<GuestbookEntry>();
    if (!result.success) {
      throw new Error("D1 did not return guestbook entries successfully.");
    }
    const entriesById = new Map<number, GuestbookEntryNode>();
    for (const row of result.results) {
      entriesById.set(row.id, {
        id: row.id,
        parentId: row.parentId ?? null,
        name: row.name,
        message: row.message,
        createdAt: row.createdAt,
        canManage: row.canManage === 1,
        replies: [],
      });
    }
    const entries: GuestbookEntryNode[] = [];
    for (const entry of entriesById.values()) {
      if (entry.parentId === null) {
        entries.push(entry);
      } else {
        const parent = entriesById.get(entry.parentId);
        if (!parent) {
          throw new Error("D1 returned a reply without its parent message.");
        }
        parent.replies.push(entry);
      }
    }
    entries.sort((left, right) => right.id - left.id);
    const pending = [...entries];
    while (pending.length > 0) {
      const entry = pending.pop();
      if (!entry) continue;
      entry.replies.sort((left, right) => left.id - right.id);
      for (const reply of entry.replies) pending.push(reply);
    }
    return jsonResponse({
      entries,
      ownerName,
      pagination: {
        page,
        pageSize: paginationRequest.pageSize,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Unable to load guestbook entries from D1.", error);
    return errorResponse("guestbook_read_failed", 500);
  }
}

export async function createGuestbookEntry(
  request: Request,
  env: Env,
): Promise<Response> {
  const database = getGuestbookDatabase(env);
  if (!database) {
    return errorResponse("database_unavailable", 503);
  }

  const contentType = request.headers
    .get("Content-Type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    return errorResponse("json_required", 415);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("invalid_json", 400);
  }

  if (!isRecord(payload)) {
    return errorResponse("invalid_payload", 400);
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const message =
    typeof payload.message === "string" ? payload.message.trim() : "";
  const parentId =
    payload.parentId === undefined
      ? null
      : Number.isSafeInteger(payload.parentId) && Number(payload.parentId) > 0
        ? Number(payload.parentId)
        : NaN;

  if (name.length === 0 || name.length > MAX_GUESTBOOK_NAME_LENGTH) {
    return errorResponse("invalid_name", 400);
  }
  if (
    message.length === 0 ||
    message.length > MAX_GUESTBOOK_MESSAGE_LENGTH
  ) {
    return errorResponse("invalid_message", 400);
  }
  if (Number.isNaN(parentId)) {
    return errorResponse("invalid_parent", 400);
  }
  if (containsFilteredContent(name, message)) {
    return errorResponse("message_rejected", 422);
  }

  const rateLimitResponse = await checkRateLimit(request, env);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    if (parentId !== null) {
      const parentResult = await database
        .prepare("SELECT id FROM guestbook_messages WHERE id = ? LIMIT 1")
        .bind(parentId)
        .all<{ id: number }>();
      if (!parentResult.success) {
        throw new Error("D1 could not find the parent guestbook entry.");
      }
      if (parentResult.results.length === 0) {
        return errorResponse("parent_not_found", 404);
      }
    }

    const existingToken = getOwnerToken(request);
    const token = existingToken ?? createOwnerToken();
    const tokenHash = await hashOwnerToken(token);
    const ownerName = existingToken
      ? await getOwnerName(database, tokenHash)
      : null;
    if (ownerName !== null && name !== ownerName) {
      return errorResponse("name_unchangeable", 400);
    }

    if (await hasRecentDuplicate(database, ownerName ?? name, message)) {
      return errorResponse("message_rejected", 422);
    }

    const canonicalName = await persistOwnerName(
      database,
      tokenHash,
      ownerName ?? name,
    );
    if (name !== canonicalName) {
      return errorResponse("name_unchangeable", 400);
    }
    const result = await database
      .prepare(
        `INSERT INTO guestbook_messages (
           name, message, owner_token_hash, ip_address, parent_id
         )
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(canonicalName, message, tokenHash, getClientIp(request), parentId)
      .run();
    if (!result.success) {
      throw new Error("D1 did not save the guestbook entry successfully.");
    }
    return jsonResponse(
      { success: true, recoveryCode: token },
      201,
      existingToken ? undefined : ownerCookie(request, token),
    );
  } catch (error) {
    console.error("Unable to save a guestbook entry to D1.", error);
    return errorResponse("guestbook_write_failed", 500);
  }
}

export async function recoverGuestbookOwnership(
  request: Request,
  env: Env,
): Promise<Response> {
  const database = getGuestbookDatabase(env);
  if (!database) {
    return errorResponse("database_unavailable", 503);
  }

  const contentType = request.headers
    .get("Content-Type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    return errorResponse("json_required", 415);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("invalid_json", 400);
  }
  const recoveryCode =
    isRecord(payload) && typeof payload.recoveryCode === "string"
      ? payload.recoveryCode.trim().toLowerCase()
      : "";
  if (!OWNER_TOKEN_PATTERN.test(recoveryCode)) {
    return errorResponse("invalid_recovery_code", 400);
  }

  const rateLimitResponse = await checkRateLimit(request, env);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const tokenHash = await hashOwnerToken(recoveryCode);
    const ownerName = await getOwnerName(database, tokenHash);
    if (ownerName === null) {
      return errorResponse("invalid_recovery_code", 400);
    }
    await persistOwnerName(database, tokenHash, ownerName);
    return jsonResponse(
      { success: true },
      200,
      ownerCookie(request, recoveryCode),
    );
  } catch (error) {
    console.error("Unable to recover guestbook ownership.", error);
    return errorResponse("guestbook_recovery_failed", 500);
  }
}

export async function updateGuestbookEntry(
  request: Request,
  env: Env,
  id: number,
): Promise<Response> {
  const database = getGuestbookDatabase(env);
  const token = getOwnerToken(request);
  const clientIp = getClientIp(request);
  if (!database) {
    return errorResponse("database_unavailable", 503);
  }
  if (!token && !clientIp) {
    return errorResponse("message_rejected", 404);
  }

  const contentType = request.headers
    .get("Content-Type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    return errorResponse("json_required", 415);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("invalid_json", 400);
  }
  if (!isRecord(payload)) {
    return errorResponse("invalid_payload", 400);
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const message =
    typeof payload.message === "string" ? payload.message.trim() : "";
  if (name.length === 0 || name.length > MAX_GUESTBOOK_NAME_LENGTH) {
    return errorResponse("invalid_name", 400);
  }
  if (
    message.length === 0 ||
    message.length > MAX_GUESTBOOK_MESSAGE_LENGTH
  ) {
    return errorResponse("invalid_message", 400);
  }
  if (containsFilteredContent(name, message)) {
    return errorResponse("message_rejected", 422);
  }

  const rateLimitResponse = await checkRateLimit(request, env);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const tokenHash = token ? await hashOwnerToken(token) : null;
    const accessResult = await database
      .prepare(
        `SELECT name, owner_token_hash AS ownerTokenHash
         FROM guestbook_messages
         WHERE id = ?
           AND (
             owner_token_hash = ?
             OR (ip_address = ?
               AND ip_address IS NOT NULL
               AND created_at >= strftime(
                 '%Y-%m-%dT%H:%M:%fZ',
                 'now',
                 '-${IP_ADDRESS_RETENTION_DAYS} days'
               ))
           )
         LIMIT 1`,
      )
      .bind(id, tokenHash, clientIp)
      .all<{ name: string; ownerTokenHash: string | null }>();
    if (!accessResult.success) {
      throw new Error("D1 could not verify guestbook message ownership.");
    }
    const ownedEntry = accessResult.results[0];
    if (!ownedEntry) {
      return errorResponse("message_rejected", 404);
    }

    const isTokenOwner =
      tokenHash !== null && ownedEntry.ownerTokenHash === tokenHash;
    let canonicalName = ownedEntry.name;
    if (isTokenOwner) {
      const ownerName = await getOwnerName(database, tokenHash);
      if (ownerName === null) {
        return errorResponse("message_rejected", 404);
      }
      if (name !== ownerName && name !== ownedEntry.name) {
        return errorResponse("name_unchangeable", 400);
      }
      canonicalName = await persistOwnerName(database, tokenHash, ownerName);
    } else if (name !== ownedEntry.name) {
      return errorResponse("name_unchangeable", 400);
    }
    if (await hasRecentDuplicate(database, canonicalName, message, id)) {
      return errorResponse("message_rejected", 422);
    }

    const result = await database
      .prepare(
        `UPDATE guestbook_messages
         SET name = ?, message = ?
         WHERE id = ?
           AND (
             owner_token_hash = ?
             OR (ip_address = ?
               AND ip_address IS NOT NULL
               AND created_at >= strftime(
                 '%Y-%m-%dT%H:%M:%fZ',
                 'now',
                 '-${IP_ADDRESS_RETENTION_DAYS} days'
               ))
           )
         RETURNING id`,
      )
      .bind(canonicalName, message, id, tokenHash, clientIp)
      .all<{ id: number }>();
    if (!result.success) {
      throw new Error("D1 did not update the guestbook entry successfully.");
    }
    if (result.results.length === 0) {
      return errorResponse("message_rejected", 404);
    }
    return jsonResponse({ success: true });
  } catch (error) {
    console.error("Unable to update a guestbook entry in D1.", error);
    return errorResponse("guestbook_update_failed", 500);
  }
}

export async function deleteGuestbookEntry(
  request: Request,
  env: Env,
  id: number,
): Promise<Response> {
  const database = getGuestbookDatabase(env);
  const token = getOwnerToken(request);
  const clientIp = getClientIp(request);
  if (!database) {
    return errorResponse("database_unavailable", 503);
  }
  if (!token && !clientIp) {
    return errorResponse("message_rejected", 404);
  }

  const rateLimitResponse = await checkRateLimit(request, env);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const tokenHash = token ? await hashOwnerToken(token) : null;
    const result = await database
      .prepare(
        `DELETE FROM guestbook_messages
         WHERE id = ?
           AND (
             owner_token_hash = ?
             OR (ip_address = ?
               AND ip_address IS NOT NULL
               AND created_at >= strftime(
                 '%Y-%m-%dT%H:%M:%fZ',
                 'now',
                 '-${IP_ADDRESS_RETENTION_DAYS} days'
               ))
           )
         RETURNING id`,
      )
      .bind(id, tokenHash, clientIp)
      .all<{ id: number }>();
    if (!result.success) {
      throw new Error("D1 did not delete the guestbook entry successfully.");
    }
    if (result.results.length === 0) {
      return errorResponse("message_rejected", 404);
    }
    return jsonResponse({ success: true });
  } catch (error) {
    console.error("Unable to delete a guestbook entry from D1.", error);
    return errorResponse("guestbook_delete_failed", 500);
  }
}
