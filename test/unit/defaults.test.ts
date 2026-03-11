import { describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config.js";
import { normalizeToolInput } from "../../src/input.js";

describe("default values and overrides", () => {
  it("uses config defaults when optional inputs are omitted", () => {
    const config = loadConfig({
      WEATHER_DEFAULT_LANG: "zh",
      WEATHER_DEFAULT_TEMPERATURE_UNIT: "celsius",
      WEATHER_DEFAULT_WIND_SPEED_UNIT: "kmh"
    });

    const normalized = normalizeToolInput({ query: "Beijing" }, config);

    expect(normalized.lang).toBe("zh");
    expect(normalized.temperatureUnit).toBe("celsius");
    expect(normalized.windSpeedUnit).toBe("kmh");
    expect(normalized.timezone).toBe("auto");
  });

  it("allows request-level overrides", () => {
    const config = loadConfig({
      WEATHER_DEFAULT_LANG: "zh",
      WEATHER_DEFAULT_TEMPERATURE_UNIT: "celsius",
      WEATHER_DEFAULT_WIND_SPEED_UNIT: "kmh"
    });

    const normalized = normalizeToolInput(
      {
        query: "Boston",
        lang: "en",
        temperature_unit: "fahrenheit",
        wind_speed_unit: "mph",
        timezone: "America/New_York"
      },
      config
    );

    expect(normalized.lang).toBe("en");
    expect(normalized.temperatureUnit).toBe("fahrenheit");
    expect(normalized.windSpeedUnit).toBe("mph");
    expect(normalized.timezone).toBe("America/New_York");
  });

  it("falls back to built-in defaults for invalid env values", () => {
    const config = loadConfig({
      WEATHER_DEFAULT_LANG: "invalid",
      WEATHER_DEFAULT_TEMPERATURE_UNIT: "invalid",
      WEATHER_DEFAULT_WIND_SPEED_UNIT: "invalid",
      WEATHER_TIMEOUT_MS: "-1"
    });

    expect(config.defaultLang).toBe("zh");
    expect(config.defaultTemperatureUnit).toBe("celsius");
    expect(config.defaultWindSpeedUnit).toBe("kmh");
    expect(config.timeoutMs).toBe(8000);
  });
});

