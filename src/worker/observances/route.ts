import type { CloudflareRequest } from "../types";
import {
  PRIVATE_CACHEABLE_HEADERS,
  PRIVATE_CACHE_HEADERS,
} from "../shared";
import {
  isNagerHoliday,
  isValidDate,
  parseDaysOfTheYearRss,
} from "./parse";

const NAGER_HOLIDAYS_URL = "https://date.nager.at/api/v3/PublicHolidays";
const DAYS_OF_THE_YEAR_RSS_URL = "https://www.daysoftheyear.com/rss/";
const UPSTREAM_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:161.0) Gecko/20100101 Firefox/161.0";

async function getNationalHolidays(
  date: string,
  countryCode: string,
): Promise<string[]> {
  const response = await fetch(
    `${NAGER_HOLIDAYS_URL}/${date.slice(0, 4)}/${countryCode}`,
  );
  if (!response.ok) {
    throw new Error(`Nager.Date returned HTTP ${response.status}.`);
  }

  const result: unknown = await response.json();
  if (!Array.isArray(result)) {
    throw new Error("Nager.Date returned invalid holiday data.");
  }

  return result
    .filter(isNagerHoliday)
    .filter((holiday) => holiday.date === date)
    .map((holiday) => holiday.name);
}

async function getInformalObservances(): Promise<string[]> {
  const response = await fetch(DAYS_OF_THE_YEAR_RSS_URL, {
    headers: {
      Accept: "application/rss+xml, application/xml, text/xml",
      "User-Agent": UPSTREAM_USER_AGENT,
    },
  });
  if (!response.ok) {
    throw new Error(`Days Of The Year returned HTTP ${response.status}.`);
  }

  const xml = await response.text();
  if (xml.length > 500_000) {
    throw new Error("Days Of The Year RSS response was unexpectedly large.");
  }

  const observances = parseDaysOfTheYearRss(xml);
  if (!observances) {
    throw new Error("Days Of The Year returned invalid RSS data.");
  }
  return observances;
}

export async function getDailyObservances(
  request: Request,
  url: URL,
): Promise<Response> {
  const date = url.searchParams.get("date");
  if (!date || !isValidDate(date)) {
    return Response.json(
      { error: "Provide a valid date in YYYY-MM-DD format." },
      { status: 400 },
    );
  }

  const countryCode = (request as CloudflareRequest).cf?.country?.toUpperCase();
  const sources: Promise<string[]>[] = [getInformalObservances()];
  if (countryCode && /^[A-Z]{2}$/.test(countryCode)) {
    sources.push(getNationalHolidays(date, countryCode));
  }

  const results = await Promise.allSettled(sources);
  const observances: string[] = [];
  let successfulSources = 0;
  for (const result of results) {
    if (result.status === "fulfilled") {
      successfulSources += 1;
      observances.push(...result.value);
    } else {
      console.error("Daily observance source request failed.", result.reason);
    }
  }

  if (successfulSources === 0) {
    return Response.json(
      { error: "Daily observance services are unavailable." },
      { status: 502, headers: PRIVATE_CACHE_HEADERS },
    );
  }

  const uniqueObservances = [...new Set(observances)];
  return Response.json(
    { observances: uniqueObservances },
    { headers: PRIVATE_CACHEABLE_HEADERS },
  );
}
