import { describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config.js";
import { UserInputError } from "../../src/errors.js";
import { normalizeToolInput } from "../../src/input.js";

describe("normalizeToolInput - location validation", () => {
  const config = loadConfig();

  it("rejects when query and coordinates are both provided", () => {
    expect(() =>
      normalizeToolInput(
        {
          query: "Shanghai",
          latitude: 31.23,
          longitude: 121.47
        },
        config
      )
    ).toThrow(UserInputError);
  });

  it("rejects when no location input is provided", () => {
    expect(() => normalizeToolInput({}, config)).toThrow(UserInputError);
  });

  it("rejects when only one coordinate is provided", () => {
    expect(() =>
      normalizeToolInput(
        {
          latitude: 31.23
        },
        config
      )
    ).toThrow(UserInputError);
  });
});

describe("normalizeToolInput - query-only input", () => {
  const config = loadConfig({
    WEATHER_DEFAULT_LANG: "zh",
    WEATHER_DEFAULT_TEMPERATURE_UNIT: "celsius",
    WEATHER_DEFAULT_WIND_SPEED_UNIT: "kmh"
  });

  it("normalizes a simple query with defaults", () => {
    const result = normalizeToolInput({ query: "Tokyo" }, config);

    expect(result.location).toEqual({ kind: "query", query: "Tokyo" });
    expect(result.lang).toBe("zh");
    expect(result.temperatureUnit).toBe("celsius");
    expect(result.windSpeedUnit).toBe("kmh");
    expect(result.timezone).toBe("auto");
  });

  it("trims whitespace from query", () => {
    const result = normalizeToolInput({ query: "  London  " }, config);
    expect(result.location).toEqual({ kind: "query", query: "London" });
  });

  it("rejects a whitespace-only query", () => {
    expect(() => normalizeToolInput({ query: "   " }, config)).toThrow(
      UserInputError
    );
  });

  it("applies explicit timezone when provided", () => {
    const result = normalizeToolInput(
      { query: "Paris", timezone: "Europe/Paris" },
      config
    );
    expect(result.timezone).toBe("Europe/Paris");
  });
});

describe("normalizeToolInput - coordinates-only input", () => {
  const config = loadConfig({
    WEATHER_DEFAULT_LANG: "en",
    WEATHER_DEFAULT_TEMPERATURE_UNIT: "fahrenheit",
    WEATHER_DEFAULT_WIND_SPEED_UNIT: "mph"
  });

  it("normalizes valid coordinates with defaults", () => {
    const result = normalizeToolInput(
      { latitude: 40.71, longitude: -74.01 },
      config
    );

    expect(result.location).toEqual({
      kind: "coordinates",
      latitude: 40.71,
      longitude: -74.01
    });
    expect(result.lang).toBe("en");
    expect(result.temperatureUnit).toBe("fahrenheit");
    expect(result.windSpeedUnit).toBe("mph");
    expect(result.timezone).toBe("auto");
  });

  it("accepts boundary values (90, -90, 180, -180)", () => {
    const result = normalizeToolInput(
      { latitude: 90, longitude: -180 },
      config
    );
    expect(result.location).toEqual({
      kind: "coordinates",
      latitude: 90,
      longitude: -180
    });

    const result2 = normalizeToolInput(
      { latitude: -90, longitude: 180 },
      config
    );
    expect(result2.location).toEqual({
      kind: "coordinates",
      latitude: -90,
      longitude: 180
    });
  });

  it("accepts zero coordinates", () => {
    const result = normalizeToolInput(
      { latitude: 0, longitude: 0 },
      config
    );
    expect(result.location).toEqual({
      kind: "coordinates",
      latitude: 0,
      longitude: 0
    });
  });
});

describe("normalizeToolInput - invalid coordinates", () => {
  const config = loadConfig();

  it("rejects latitude > 90", () => {
    expect(() =>
      normalizeToolInput({ latitude: 91, longitude: 0 }, config)
    ).toThrow(UserInputError);
  });

  it("rejects latitude < -90", () => {
    expect(() =>
      normalizeToolInput({ latitude: -91, longitude: 0 }, config)
    ).toThrow(UserInputError);
  });

  it("rejects longitude > 180", () => {
    expect(() =>
      normalizeToolInput({ latitude: 0, longitude: 181 }, config)
    ).toThrow(UserInputError);
  });

  it("rejects longitude < -180", () => {
    expect(() =>
      normalizeToolInput({ latitude: 0, longitude: -181 }, config)
    ).toThrow(UserInputError);
  });

  it("rejects when only longitude is provided", () => {
    expect(() =>
      normalizeToolInput({ longitude: 121.47 }, config)
    ).toThrow(UserInputError);
  });

  it("rejects query combined with latitude only", () => {
    expect(() =>
      normalizeToolInput({ query: "Beijing", latitude: 39.9 }, config)
    ).toThrow(UserInputError);
  });
});

