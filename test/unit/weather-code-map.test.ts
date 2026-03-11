import { describe, expect, it } from "vitest";
import { weatherCodeToDescription } from "../../src/weatherCodes.js";

describe("weatherCodeToDescription", () => {
  it("maps known weather code in Chinese", () => {
    expect(weatherCodeToDescription(61, "zh")).toBe("小雨");
  });

  it("maps known weather code in English", () => {
    expect(weatherCodeToDescription(61, "en")).toBe("Slight rain");
  });

  it("returns unknown fallback for unmapped code", () => {
    expect(weatherCodeToDescription(999, "en")).toContain("Unknown weather");
    expect(weatherCodeToDescription(999, "zh")).toContain("未知天气");
  });
});

