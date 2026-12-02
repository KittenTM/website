import { isRecord } from "../shared";

const IPAPI_URL = "https://ipapi.co/json/";
const IPWHO_URL = "https://ipwho.is/";

async function fetchLocation(
  url: string,
  provider: string,
  countryField: "country_name" | "country",
): Promise<string> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`${provider} returned HTTP ${response.status}.`);
  }

  const result: unknown = await response.json();
  if (!isRecord(result)) {
    throw new Error(`${provider} returned invalid location data.`);
  }
  if (
    (provider === "ipapi.co" && result.error === true) ||
    (provider === "ipwho.is" && result.success !== true)
  ) {
    throw new Error(
      typeof result.reason === "string"
        ? result.reason
        : typeof result.message === "string"
          ? result.message
          : `${provider} could not determine a location.`,
    );
  }

  const location = [result.city, result.region, result[countryField]]
    .filter(
      (part): part is string =>
        typeof part === "string" && part.trim() !== "",
    )
    .map((part) => part.trim())
    .join(", ");
  if (!location) {
    throw new Error(`${provider} did not return city, region, or country data.`);
  }

  return location;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown geolocation error.";
}

export async function getLocalIpLocation(): Promise<string> {
  try {
    return await fetchLocation(IPAPI_URL, "ipapi.co", "country_name");
  } catch (ipapiError) {
    console.warn("ipapi.co geolocation failed; trying ipwho.is.", ipapiError);
    try {
      return await fetchLocation(IPWHO_URL, "ipwho.is", "country");
    } catch (ipwhoError) {
      throw new Error(
        `ipapi.co failed: ${errorMessage(ipapiError)}; ` +
          `ipwho.is failed: ${errorMessage(ipwhoError)}`,
      );
    }
  }
}
