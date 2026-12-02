import type { Env, CloudflareRequest } from "../types";
import { PRIVATE_CACHE_HEADERS } from "../shared";
import { getLocalIpLocation } from "./location";

export async function getVisitorInformation(
  request: Request,
  env: Env,
): Promise<Response> {
  const cloudflareRequest = request as CloudflareRequest;
  const location = [
    cloudflareRequest.cf?.city,
    cloudflareRequest.cf?.region,
    cloudflareRequest.cf?.country,
  ]
    .filter(
      (part): part is string =>
        typeof part === "string" && part.trim() !== "",
    )
    .map((part) => part.trim())
    .join(", ");
  if (location) {
    return Response.json(
      { location, reason: null },
      { headers: PRIVATE_CACHE_HEADERS },
    );
  }

  if (env.ENABLE_LOCAL_IP_GEOLOCATION === true) {
    try {
      const localLocation = await getLocalIpLocation();
      return Response.json(
        { location: localLocation, reason: null },
        { headers: PRIVATE_CACHE_HEADERS },
      );
    } catch (error) {
      console.error("Local IP geolocation lookup failed.", error);
      const details =
        error instanceof Error ? error.message : "Unknown geolocation error.";
      return Response.json(
        {
          location: null,
          reason: `Local IP geolocation lookup failed: ${details}`,
        },
        { headers: PRIVATE_CACHE_HEADERS },
      );
    }
  }

  const reason = cloudflareRequest.cf
    ? "Cloudflare provided no city, region, or country metadata for this request."
    : "Cloudflare geolocation metadata is unavailable; this commonly occurs on local development servers.";

  return Response.json(
    { location: location || null, reason },
    { headers: PRIVATE_CACHE_HEADERS },
  );
}
