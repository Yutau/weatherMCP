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

describe("loadConfig - valid environment variables", () => {
  it("parses lang=en correctly", () => {
    const config = loadConfig({ WEATHER_DEFAULT_LANG: "en" });
    expect(config.defaultLang).toBe("en");
  });

  it("parses lang=zh correctly", () => {
    const config = loadConfig({ WEATHER_DEFAULT_LANG: "zh" });
    expect(config.defaultLang).toBe("zh");
  });

  it("parses temperature_unit=fahrenheit correctly", () => {
    const config = loadConfig({ WEATHER_DEFAULT_TEMPERATURE_UNIT: "fahrenheit" });
    expect(config.defaultTemperatureUnit).toBe("fahrenheit");
  });

  it("parses all wind speed units correctly", () => {
    for (const unit of ["kmh", "ms", "mph", "kn"] as const) {
      const config = loadConfig({ WEATHER_DEFAULT_WIND_SPEED_UNIT: unit });
      expect(config.defaultWindSpeedUnit).toBe(unit);
    }
  });

  it("parses a valid timeout", () => {
    const config = loadConfig({ WEATHER_TIMEOUT_MS: "5000" });
    expect(config.timeoutMs).toBe(5000);
  });

  it("trims and lowercases env values", () => {
    const config = loadConfig({
      WEATHER_DEFAULT_LANG: "  EN  ",
      WEATHER_DEFAULT_TEMPERATURE_UNIT: "  Fahrenheit  ",
      WEATHER_DEFAULT_WIND_SPEED_UNIT: " MPH "
    });

    expect(config.defaultLang).toBe("en");
    expect(config.defaultTemperatureUnit).toBe("fahrenheit");
    expect(config.defaultWindSpeedUnit).toBe("mph");
  });
});

describe("loadConfig - fallback to defaults", () => {
  it("uses defaults when env vars are missing", () => {
    const config = loadConfig({});

    expect(config.defaultLang).toBe("zh");
    expect(config.defaultTemperatureUnit).toBe("celsius");
    expect(config.defaultWindSpeedUnit).toBe("kmh");
    expect(config.timeoutMs).toBe(8000);
  });

  it("uses defaults when env vars are undefined", () => {
    const config = loadConfig({
      WEATHER_DEFAULT_LANG: undefined,
      WEATHER_DEFAULT_TEMPERATURE_UNIT: undefined,
      WEATHER_DEFAULT_WIND_SPEED_UNIT: undefined,
      WEATHER_TIMEOUT_MS: undefined
    });

    expect(config.defaultLang).toBe("zh");
    expect(config.defaultTemperatureUnit).toBe("celsius");
    expect(config.defaultWindSpeedUnit).toBe("kmh");
    expect(config.timeoutMs).toBe(8000);
  });

  it("uses default timeout for non-numeric value", () => {
    const config = loadConfig({ WEATHER_TIMEOUT_MS: "not-a-number" });
    expect(config.timeoutMs).toBe(8000);
  });

  it("uses default timeout for zero", () => {
    const config = loadConfig({ WEATHER_TIMEOUT_MS: "0" });
    expect(config.timeoutMs).toBe(8000);
  });
});

