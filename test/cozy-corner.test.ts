import { describe, expect, it } from "bun:test";
import COZY_CORNER_IDEAS from "../src/data/cozyCornerIdeas.json";

describe("Cozy Corner ideas", () => {
  it("provides 100 unique ideas in English and Japanese", () => {
    expect(COZY_CORNER_IDEAS).toHaveLength(100);

    for (const locale of ["en", "ja"] as const) {
      const ideas = COZY_CORNER_IDEAS.map((idea) => idea[locale]);
      expect(ideas.every((idea) => idea.trim().length > 0)).toBe(true);
      expect(new Set(ideas).size).toBe(100);
    }
  });
});
