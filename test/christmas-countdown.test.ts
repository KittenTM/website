import { describe, expect, it } from "bun:test";
import { getChristmasCountdown } from "../src/components/holiday/ChristmasCountdown.js";

describe("Christmas countdown", () => {
  it("calculates time remaining before Christmas", () => {
    expect(
      getChristmasCountdown(new Date(2026, 11, 24, 22, 30)),
    ).toEqual({
      isChristmasDay: false,
      days: 0,
      hours: "01",
      minutes: "30",
    });
  });

  it("shows a Christmas-day state instead of counting down a full year", () => {
    expect(getChristmasCountdown(new Date(2026, 11, 25, 12))).toEqual({
      isChristmasDay: true,
      days: 0,
      hours: "00",
      minutes: "00",
    });
  });

  it("counts toward next year's Christmas after this year's has passed", () => {
    expect(getChristmasCountdown(new Date(2026, 11, 26))).toEqual({
      isChristmasDay: false,
      days: 364,
      hours: "00",
      minutes: "00",
    });
  });
});
