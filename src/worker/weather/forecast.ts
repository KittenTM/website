import { normalizeJmaForecast } from "../../weather/jma";
import type { ForecastResponse, JapanWeatherRegion } from "../../types/weather";

const JMA_FORECAST_URL =
  "https://www.jma.go.jp/bosai/forecast/data/forecast/";

export async function fetchJmaForecast(
  region: Pick<
    JapanWeatherRegion,
    | "forecastCode"
    | "weatherAreaCode"
    | "precipitationAreaCode"
    | "temperatureAreaName"
  >,
): Promise<ForecastResponse> {
  const response = await fetch(`${JMA_FORECAST_URL}${region.forecastCode}.json`);
  if (!response.ok) {
    throw new Error(`JMA returned HTTP ${response.status}.`);
  }

  const result: unknown = await response.json();
  const daily = normalizeJmaForecast(result, region);
  if (!daily) {
    throw new Error("JMA returned incomplete forecast data.");
  }

  return { daily };
}

export function weatherServiceError(error: unknown): Response {
  console.error("JMA forecast request failed.", error);
  return Response.json(
    { error: "The Japan Meteorological Agency forecast is unavailable." },
    { status: 502 },
  );
}
