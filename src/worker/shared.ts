export const CACHE_HEADERS = { "Cache-Control": "public, max-age=300" };
export const PRIVATE_CACHE_HEADERS = { "Cache-Control": "no-store" };
export const PRIVATE_CACHEABLE_HEADERS = {
  "Cache-Control": "private, max-age=300",
};
export const SPLATOON_CACHE_HEADERS = { "Cache-Control": "public, max-age=300" };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
