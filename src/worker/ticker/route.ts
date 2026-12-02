import { getDailyObservances } from "../observances/route";
import {
  PRIVATE_CACHEABLE_HEADERS,
  PRIVATE_CACHE_HEADERS,
  isRecord,
} from "../shared";
import type { Env } from "../types";
import { getVisitorInformation } from "../visitor/route";

export async function getTickerData(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response> {
  const includeLocation = url.searchParams.get("includeLocation") !== "false";
  const [visitorResponse, observanceResponse] = await Promise.all([
    includeLocation ? getVisitorInformation(request, env) : null,
    getDailyObservances(request, url),
  ]);
  const [visitorData, observanceData] = await Promise.all([
    visitorResponse?.json() as Promise<unknown> | undefined,
    observanceResponse.json() as Promise<unknown>,
  ]);

  const visitorIsValid =
    !includeLocation ||
    (isRecord(visitorData) &&
      "location" in visitorData &&
      (typeof visitorData.location === "string" ||
        visitorData.location === null) &&
      "reason" in visitorData &&
      (typeof visitorData.reason === "string" ||
        visitorData.reason === null));
  const observancesAreValid =
    isRecord(observanceData) &&
    Array.isArray(observanceData.observances) &&
    observanceData.observances.every(
      (observance) => typeof observance === "string",
    );
  const headers =
    (visitorResponse?.ok ?? true) && observanceResponse.ok
      ? PRIVATE_CACHEABLE_HEADERS
      : PRIVATE_CACHE_HEADERS;

  return Response.json(
    {
      location:
        includeLocation && visitorIsValid && isRecord(visitorData)
          ? visitorData.location
          : null,
      locationError:
        !includeLocation
          ? null
          : visitorIsValid && isRecord(visitorData)
            ? visitorData.reason
            : "Visitor location response was invalid.",
      observances: observancesAreValid ? observanceData.observances : [],
      observanceError: observancesAreValid
        ? null
        : isRecord(observanceData) && typeof observanceData.error === "string"
          ? observanceData.error
          : "Daily observance response was invalid.",
    },
    { headers },
  );
}
