import type { DailyForecast } from "../types/weather";

export interface JmaForecastLocation {
  weatherAreaCode: string;
  temperatureAreaName: string;
}

interface JmaArea {
  area: {
    name: string;
    code: string;
  };
  weatherCodes?: string[];
  pops?: string[];
  tempsMin?: string[];
  tempsMax?: string[];
  temps?: string[];
}

interface JmaTimeSeries {
  timeDefines: string[];
  areas: JmaArea[];
}

interface JmaForecastRecord {
  timeSeries: JmaTimeSeries[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isJmaArea(value: unknown): value is JmaArea {
  if (!isRecord(value) || !isRecord(value.area)) return false;

  if (typeof value.area.name !== "string" || typeof value.area.code !== "string") {
    return false;
  }

  return ["weatherCodes", "pops", "tempsMin", "tempsMax", "temps"].every(
    (key) => value[key] === undefined || isStringArray(value[key]),
  );
}

function isJmaTimeSeries(value: unknown): value is JmaTimeSeries {
  return (
    isRecord(value) &&
    isStringArray(value.timeDefines) &&
    Array.isArray(value.areas) &&
    value.areas.every(isJmaArea)
  );
}

function isJmaForecastRecord(value: unknown): value is JmaForecastRecord {
  return (
    isRecord(value) &&
    Array.isArray(value.timeSeries) &&
    value.timeSeries.every(isJmaTimeSeries)
  );
}

function parseJmaNumber(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function getSameDayTemperatures(
  records: JmaForecastRecord[],
  areaName: string,
  date: string,
): number[] {
  const temperatures: number[] = [];

  for (const series of records.flatMap((record) => record.timeSeries)) {
    const area = series.areas.find(
      (candidate) =>
        candidate.area.name === areaName && Array.isArray(candidate.temps),
    );
    if (!area?.temps) continue;

    area.temps.forEach((temperature, index) => {
      if (series.timeDefines[index]?.slice(0, 10) !== date) return;
      const parsed = parseJmaNumber(temperature);
      if (parsed !== null) temperatures.push(parsed);
    });
  }

  return temperatures;
}

function getSameDayRainProbability(
  records: JmaForecastRecord[],
  areaCode: string,
  date: string,
): number | null {
  const probabilities: number[] = [];

  for (const series of records.flatMap((record) => record.timeSeries)) {
    const area = series.areas.find(
      (candidate) =>
        candidate.area.code === areaCode && Array.isArray(candidate.pops),
    );
    if (!area?.pops) continue;

    area.pops.forEach((probability, index) => {
      if (series.timeDefines[index]?.slice(0, 10) !== date) return;
      const parsed = parseJmaNumber(probability);
      if (parsed !== null) probabilities.push(parsed);
    });
  }

  return probabilities.length ? Math.max(...probabilities) : null;
}

export function normalizeJmaForecast(
  value: unknown,
  location: JmaForecastLocation,
): DailyForecast | null {
  if (!Array.isArray(value) || !value.every(isJmaForecastRecord)) return null;

  const records = value as JmaForecastRecord[];
  const series = records.flatMap((record) => record.timeSeries);
  const weatherSeries = series.find(
    (candidate) =>
      candidate.timeDefines.length === 7 &&
      candidate.areas.some(
        (area) =>
          area.area.code === location.weatherAreaCode &&
          area.weatherCodes?.length === 7,
      ),
  );
  const weatherArea = weatherSeries?.areas.find(
    (area) => area.area.code === location.weatherAreaCode,
  );
  const temperatureSeries = series.find(
    (candidate) =>
      candidate.timeDefines.length === 7 &&
      candidate.areas.some(
        (area) =>
          area.area.name === location.temperatureAreaName &&
          area.tempsMin?.length === 7 &&
          area.tempsMax?.length === 7,
      ),
  );
  const temperatureArea = temperatureSeries?.areas.find(
    (area) => area.area.name === location.temperatureAreaName,
  );

  if (
    !weatherSeries ||
    !weatherArea?.weatherCodes ||
    !temperatureArea?.tempsMin ||
    !temperatureArea.tempsMax
  ) {
    return null;
  }

  const dates = weatherSeries.timeDefines.map((dateTime) => dateTime.slice(0, 10));
  const weatherCodes = weatherArea.weatherCodes.map(Number);
  if (
    dates.some((date) => !/^\d{4}-\d{2}-\d{2}$/.test(date)) ||
    weatherCodes.some((code) => !Number.isInteger(code))
  ) {
    return null;
  }

  const high = temperatureArea.tempsMax.map(parseJmaNumber);
  const low = temperatureArea.tempsMin.map(parseJmaNumber);
  const sameDayTemperatures = getSameDayTemperatures(
    records,
    location.temperatureAreaName,
    dates[0],
  );
  if (sameDayTemperatures.length) {
    high[0] ??= Math.max(...sameDayTemperatures);
    low[0] ??= Math.min(...sameDayTemperatures);
  }

  return {
    time: dates,
    weather_code: weatherCodes,
    temperature_2m_max: high,
    temperature_2m_min: low,
    precipitation_probability_max: dates.map((date, index) =>
      parseJmaNumber(weatherArea.pops?.[index]) ??
      getSameDayRainProbability(
        records,
        location.precipitationAreaCode ?? location.weatherAreaCode,
        date,
      ),
    ),
  };
}
