import type { Env } from "../types";
import { CACHE_HEADERS } from "../shared";
import { parseGravatarProfile } from "./parse";
import type { GravatarProfile } from "../../types/gravatar";

const GRAVATAR_PROFILE_API_URL = "https://en.gravatar.com";
const GRAVATAR_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:161.0) Gecko/20100101 Firefox/161.0";

export async function fetchGravatarProfile(
  env: Env,
): Promise<GravatarProfile> {
  const profileId = env.GRAVATAR_PROFILE_ID?.trim();
  if (!profileId || !/^[a-zA-Z0-9_-]+$/.test(profileId)) {
    throw new Error("GRAVATAR_PROFILE_ID is missing or invalid.");
  }

  const response = await fetch(
    `${GRAVATAR_PROFILE_API_URL}/${encodeURIComponent(profileId)}.json`,
    { headers: { "User-Agent": GRAVATAR_USER_AGENT } },
  );
  if (!response.ok) {
    throw new Error(`Gravatar returned HTTP ${response.status}.`);
  }

  const profile = parseGravatarProfile(await response.json());
  if (!profile) {
    throw new Error("Gravatar returned incomplete profile data.");
  }

  return profile;
}

export async function getGravatarProfile(env: Env): Promise<Response> {
  if (
    !env.GRAVATAR_PROFILE_ID?.trim() ||
    !/^[a-zA-Z0-9_-]+$/.test(env.GRAVATAR_PROFILE_ID.trim())
  ) {
    console.error("GRAVATAR_PROFILE_ID is missing or invalid.");
    return Response.json(
      { error: "The Gravatar profile is not configured." },
      { status: 500 },
    );
  }

  try {
    return Response.json(await fetchGravatarProfile(env), {
      headers: CACHE_HEADERS,
    });
  } catch (error) {
    console.error("Gravatar profile request failed.", error);
    return Response.json(
      { error: "The Gravatar profile is unavailable." },
      { status: 502 },
    );
  }
}
