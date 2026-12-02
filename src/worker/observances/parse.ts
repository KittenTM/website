import { XMLParser, XMLValidator } from "fast-xml-parser";

export function isNagerHoliday(
  value: unknown,
): value is { date: string; name: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "date" in value &&
    typeof value.date === "string" &&
    "name" in value &&
    typeof value.name === "string"
  );
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function parseDaysOfTheYearRss(xml: string): string[] | null {
  if (XMLValidator.validate(xml) !== true) return null;

  const parsed: unknown = new XMLParser({
    ignoreAttributes: true,
    htmlEntities: true,
    isArray: (_name, path) => path === "rss.channel.item",
  }).parse(xml);

  if (
    !isRecord(parsed) ||
    !isRecord(parsed.rss) ||
    !isRecord(parsed.rss.channel)
  ) {
    return null;
  }

  const items = parsed.rss.channel.item;
  if (items === undefined) return [];
  const itemList = Array.isArray(items) ? items : [items];
  const observances: string[] = [];
  for (const item of itemList) {
    if (!isRecord(item) || typeof item.title !== "string") continue;
    const title = item.title.trim();
    const prefix = "Today is ";
    if (!title.startsWith(prefix)) continue;

    const name = title.slice(prefix.length).trim();
    if (name && name.length <= 160) observances.push(name);
  }

  return [...new Set(observances)];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

