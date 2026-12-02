import { describe, expect, it } from "bun:test";
import {
  getSplatoonOneStage,
  UNKNOWN_STAGE_IMAGE,
} from "../src/data/splatoon-one-stages";
import {
  getSplatoonTwoStage,
  getSplatoonTwoStageName,
} from "../src/data/splatoon-two-stages";

describe("Splatoon 1 stage data", () => {
  it("resolves known stage IDs to names and image URLs", () => {
    expect(getSplatoonOneStage(4)).toEqual({
      id: 4,
      name: "Blackbelly Skatepark",
      imageUrl: "/images/splatoon/stages/blackbelly-skatepark.png",
      isFallback: false,
      wikiUrl: "https://splatoonwiki.org/wiki/Blackbelly_Skatepark",
    });
    expect(getSplatoonOneStage(12).wikiUrl).toBe(
      "https://splatoonwiki.org/wiki/Museum_d'Alfonsino",
    );
  });

  it("uses only local artwork URLs for known stages", () => {
    for (let stageId = 0; stageId < 16; stageId += 1) {
      expect(getSplatoonOneStage(stageId).imageUrl).toMatch(
        /^\/images\/splatoon\/stages\//,
      );
    }
  });

  it("uses the local placeholder for unknown stage IDs", () => {
    expect(getSplatoonOneStage(99)).toEqual({
      id: 99,
      name: "Unknown stage (99)",
      imageUrl: UNKNOWN_STAGE_IMAGE,
      isFallback: true,
      wikiUrl: null,
    });
  });
});

describe("Splatoon 2 stage data", () => {
  it("resolves known stage IDs to English names", () => {
    expect(getSplatoonTwoStageName(0)).toBe("The Reef");
    expect(getSplatoonTwoStageName(15)).toBe("Arowana Mall");
    expect(getSplatoonTwoStage(0).imageUrl).toBe(
      "/images/splatoon-two/stages/Ditch02.jpg",
    );
    expect(getSplatoonTwoStage(0).wikiUrl).toBe(
      "https://splatoonwiki.org/wiki/The_Reef",
    );
    expect(getSplatoonTwoStage(21).wikiUrl).toBe(
      "https://splatoonwiki.org/wiki/Ancho-V_Games",
    );
  });

  it("labels unknown stage IDs without hiding them", () => {
    expect(getSplatoonTwoStage(99)).toEqual({
      id: 99,
      name: "Unknown stage (99)",
      imageUrl: "/icons/splatoon-stage-unknown.svg",
      wikiUrl: null,
    });
  });
});
