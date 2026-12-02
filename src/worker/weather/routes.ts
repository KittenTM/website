import { JAPAN_WEATHER_REGIONS } from "../../data/regions";
import type { JapanWeatherRegion } from "../../types/weather";
import { CACHE_HEADERS } from "../shared";
import { fetchJmaForecast, weatherServiceError } from "./forecast";

export async function getForecast(url: URL): Promise<Response> {
  const locationId = url.searchParams.get("id");
  const region = JAPAN_WEATHER_REGIONS.find(
    (candidate) => candidate.id === locationId,
  );
  if (!region) {
    return Response.json(
      { error: "Choose a supported Japanese forecast location." },
      { status: 400 },
    );
  }

  try {
    const forecast = await fetchJmaForecast(region);
    return Response.json(forecast, { headers: CACHE_HEADERS });
  } catch (error) {
    return weatherServiceError(error);
  }
}

export async function getRegionalForecast(): Promise<Response> {
  try {
    const forecasts = await Promise.all(
      JAPAN_WEATHER_REGIONS.map(async (region: JapanWeatherRegion) => ({
        id: region.id,
        ...(await fetchJmaForecast(region)),
      })),
    );
    return Response.json(forecasts, { headers: CACHE_HEADERS });
  } catch (error) {
    return weatherServiceError(error);
  }
}
