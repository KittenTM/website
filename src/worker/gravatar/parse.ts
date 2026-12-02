import type { GravatarAccount, GravatarProfile } from "../../types/gravatar";
import { isRecord } from "../shared";

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isGravatarUrl(value: unknown): value is string {
  if (!isHttpsUrl(value)) return false;
  const hostname = new URL(value).hostname;
  return hostname === "gravatar.com" || hostname.endsWith(".gravatar.com");
}

function isGravatarAccount(value: unknown): value is GravatarAccount {
  return (
    isRecord(value) &&
    typeof value.display === "string" &&
    typeof value.name === "string" &&
    typeof value.shortname === "string" &&
    isHttpsUrl(value.url) &&
    value.is_hidden !== true
  );
}

function getOptionalString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

export function parseGravatarProfile(
  value: unknown,
): GravatarProfile | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.entry) ||
    !isRecord(value.entry[0])
  ) {
    return null;
  }

  const entry = value.entry[0];
  if (
    typeof entry.displayName !== "string" ||
    entry.displayName.trim() === "" ||
    !isGravatarUrl(entry.profileUrl) ||
    !isGravatarUrl(entry.thumbnailUrl)
  ) {
    return null;
  }

  const avatarUrl = new URL(entry.thumbnailUrl);
  avatarUrl.searchParams.set("size", "256");
  const accounts = Array.isArray(entry.accounts)
    ? entry.accounts.filter(isGravatarAccount).map(
        ({ display, name, shortname, url }) => ({
          display,
          name,
          shortname,
          url,
        }),
      )
    : [];

  return {
    aboutMe: getOptionalString(entry.aboutMe),
    accounts,
    avatarUrl: avatarUrl.href,
    currentLocation: getOptionalString(entry.currentLocation),
    displayName: entry.displayName,
    profileUrl: entry.profileUrl,
    pronouns: getOptionalString(entry.pronouns),
  };
}
