import { describe, expect, it } from "bun:test";
import { pickDailyObservance } from "../src/observances";
import { parseDaysOfTheYearRss } from "../src/worker/observances/parse";

describe("daily observance selection", () => {
  it("chooses one international observance when any are available", () => {
    expect(
      pickDailyObservance(
        ["National Mutt Day", "World Animal Day", "International Cheetah Day"],
        null,
        () => 0,
      ),
    ).toBe("World Animal Day");
  });

  it("avoids the previous choice when another eligible day exists", () => {
    expect(
      pickDailyObservance(
        ["National Mutt Day", "Play Basketball Day"],
        "National Mutt Day",
        () => 0,
      ),
    ).toBe("Play Basketball Day");
  });

  it("repeats the only eligible day when there is no alternative", () => {
    expect(
      pickDailyObservance(["International Cheetah Day"], "International Cheetah Day"),
    ).toBe("International Cheetah Day");
  });
});

describe("Days Of The Year RSS parsing", () => {
  it("extracts, decodes, and deduplicates today's observance titles", () => {
    const feed = `<rss version="0.92"><channel>
      <item><title>Today is National Mutt Day</title></item>
      <item><title>Today is World Women&#8217;s Day</title></item>
      <item><title>Today is National Mutt Day</title></item>
      <item><title>Tomorrow is another observance</title></item>
    </channel></rss>`;

    expect(parseDaysOfTheYearRss(feed)).toEqual([
      "National Mutt Day",
      "World Women’s Day",
    ]);
  });

  it("rejects malformed or non-RSS responses", () => {
    expect(parseDaysOfTheYearRss("<html>not an RSS feed</html>")).toBeNull();
    expect(parseDaysOfTheYearRss("<rss><channel>")).toBeNull();
  });
});
