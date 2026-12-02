import { describe, expect, it } from "bun:test";
import { localizeVisitorLocation } from "../src/locales/location";

describe("visitor location localization", () => {
  it("uses Japanese names for a Cloudflare-style Japanese location", () => {
    expect(localizeVisitorLocation("Tokyo, Tokyo, JP", "ja")).toBe(
      "東京、東京都、日本",
    );
  });

  it("translates known city and region names for a foreign location", () => {
    expect(
      localizeVisitorLocation("Seattle, Washington, United States", "ja"),
    ).toBe("シアトル、ワシントン州、アメリカ合衆国");
  });

  it("transliterates unlisted Latin city and region names", () => {
    const location = localizeVisitorLocation("Bristol, Somerset, GB", "ja");

    expect(location).not.toMatch(/[A-Za-z]/);
    expect(location.endsWith("イギリス")).toBe(true);
  });

  it("keeps location names unchanged in English", () => {
    expect(localizeVisitorLocation("Tokyo, Tokyo, JP", "en")).toBe(
      "Tokyo, Tokyo, JP",
    );
  });
});
