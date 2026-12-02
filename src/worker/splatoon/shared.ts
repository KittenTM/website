import { isRecord } from "../shared";

export interface SplatoonUpstreamErrorDetails {
  detail?: string;
  traceId?: string;
}

export function isSplatoonRule<TRule extends string>(
  value: unknown,
  allowedRules: readonly TRule[],
): value is TRule {
  return (
    typeof value === "string" &&
    allowedRules.some((rule) => rule === value)
  );
}

export function isStageIdArray(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every(
      (stageId) => Number.isSafeInteger(stageId) && stageId >= 0,
    ) &&
    new Set(value).size === value.length
  );
}

export function parseSplatoonTimestamp(value: unknown): number | null {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)
  ) {
    return null;
  }

  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().replace(".000Z", "Z") === value
    ? timestamp
    : null;
}

export function parseSplatoonUpstreamError(
  value: unknown,
): SplatoonUpstreamErrorDetails {
  if (!isRecord(value)) return {};

  const detail =
    typeof value.detail === "string"
      ? value.detail.trim().replace(/\s+/g, " ").slice(0, 500)
      : "";
  const traceId =
    typeof value.traceId === "string" &&
    /^[A-Za-z0-9-]{1,128}$/.test(value.traceId)
      ? value.traceId
      : "";

  return {
    ...(detail ? { detail } : {}),
    ...(traceId ? { traceId } : {}),
  };
}
