import { describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config.js";
import {
  LocationNotFoundError,
  UpstreamTimeoutError
} from "../../src/errors.js";
import { normalizeToolInput } from "../../src/input.js";
import { WeatherService } from "../../src/weatherService.js";

function toUrl(input: URL | RequestInfo): URL {
  if (input instanceof URL) {
    return input;
  }
  if (typeof input === "string") {
    return new URL(input);
  }
  return new URL(input.url);
}

function jsonResponse(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" }
  });
}

describe("WeatherService integration with mocked HTTP", () => {
  it("fetches current weather by city query via geocoding", async () => {
    const fetchImpl: typeof fetch = async (input) => {
      const url = toUrl(input);
      if (url.pathname === "/geocode") {
        return jsonResponse(200, {
          results: [
            {
              name: "Shanghai",
              country: "China",
              admin1: "Shanghai",
              timezone: "Asia/Shanghai",
              latitude: 31.2304,
              longitude: 121.4737
            }
          ]
        });
      }

      if (url.pathname === "/forecast") {
        return jsonResponse(200, {
          timezone: "Asia/Shanghai",
          current_units: {
            temperature_2m: "°C",
            wind_speed_10m: "km/h"
          },
          current: {
            time: "2026-03-10T10:00",
            temperature_2m: 19.2,
            apparent_temperature: 18.4,
            relative_humidity_2m: 62,
            wind_speed_10m: 12.3,
            wind_direction_10m: 210,
            weather_code: 2
          }
        });
      }

      return jsonResponse(404, { error: "unknown route" });
    };

    const config = loadConfig();
    const service = new WeatherService(config, {
      geocodingBaseUrl: "https://mock.test/geocode",
      forecastBaseUrl: "https://mock.test/forecast",
      fetchImpl,
      retryDelayMs: 1
    });

    const normalizedInput = normalizeToolInput({ query: "Shanghai" }, config);
    const result = await service.getCurrentWeather(normalizedInput);

    expect(result.resolved_location.name).toBe("Shanghai");
    expect(result.resolved_location.country).toBe("China");
    expect(result.current.temperature).toBe(19.2);
    expect(result.current.weather_description).toBe("多云");
  });

  it("fetches forecast by latitude/longitude without geocoding", async () => {
    const fetchImpl: typeof fetch = async (input) => {
      const url = toUrl(input);
      if (url.pathname !== "/forecast") {
        return jsonResponse(404, { error: "route not found" });
      }

      return jsonResponse(200, {
        timezone: "America/New_York",
        daily_units: {
          temperature_2m_max: "°F"
        },
        daily: {
          time: ["2026-03-10", "2026-03-11", "2026-03-12"],
          weather_code: [1, 3, 61],
          temperature_2m_max: [62, 59, 55],
          temperature_2m_min: [49, 47, 44],
          precipitation_probability_max: [10, 30, 70]
        }
      });
    };

    const config = loadConfig();
    const service = new WeatherService(config, {
      geocodingBaseUrl: "https://mock.test/geocode",
      forecastBaseUrl: "https://mock.test/forecast",
      fetchImpl,
      retryDelayMs: 1
    });

    const normalizedInput = normalizeToolInput(
      {
        latitude: 40.7128,
        longitude: -74.006,
        lang: "en",
        temperature_unit: "fahrenheit",
        wind_speed_unit: "mph",
        timezone: "America/New_York"
      },
      config
    );

    const result = await service.getWeatherForecast(normalizedInput);

    expect(result.forecast_days).toHaveLength(3);
    expect(result.forecast_days[0]?.weather_description).toBe("Mainly clear");
    expect(result.units.temperature_symbol).toBe("°F");
    expect(result.units.wind_speed_symbol).toBe("mph");
  });

  it("returns a not-found error when geocoding has no result", async () => {
    const fetchImpl: typeof fetch = async (input) => {
      const url = toUrl(input);
      if (url.pathname === "/geocode") {
        return jsonResponse(200, { results: [] });
      }

      return jsonResponse(404, { error: "unexpected route" });
    };

    const config = loadConfig();
    const service = new WeatherService(config, {
      geocodingBaseUrl: "https://mock.test/geocode",
      forecastBaseUrl: "https://mock.test/forecast",
      fetchImpl,
      retryDelayMs: 1
    });

    const normalizedInput = normalizeToolInput(
      { query: "CityThatDoesNotExistXYZ" },
      config
    );

    await expect(service.getCurrentWeather(normalizedInput)).rejects.toThrow(
      LocationNotFoundError
    );
  });

  it("retries once on transient 5xx and then succeeds", async () => {
    let forecastCalls = 0;

    const fetchImpl: typeof fetch = async (input) => {
      const url = toUrl(input);
      if (url.pathname !== "/forecast") {
        return jsonResponse(404, { error: "unexpected route" });
      }

      forecastCalls += 1;
      if (forecastCalls === 1) {
        return jsonResponse(500, { error: "temporary upstream issue" });
      }

      return jsonResponse(200, {
        timezone: "UTC",
        current_units: {
          temperature_2m: "°C",
          wind_speed_10m: "km/h"
        },
        current: {
          time: "2026-03-10T10:00",
          temperature_2m: 20,
          apparent_temperature: 19.5,
          relative_humidity_2m: 50,
          wind_speed_10m: 7.2,
          wind_direction_10m: 180,
          weather_code: 0
        }
      });
    };

    const config = loadConfig();
    const service = new WeatherService(config, {
      geocodingBaseUrl: "https://mock.test/geocode",
      forecastBaseUrl: "https://mock.test/forecast",
      fetchImpl,
      retryDelayMs: 1
    });

    const normalizedInput = normalizeToolInput(
      { latitude: 0, longitude: 0 },
      config
    );

    const result = await service.getCurrentWeather(normalizedInput);

    expect(forecastCalls).toBe(2);
    expect(result.current.temperature).toBe(20);
  });

  it("raises timeout error on slow upstream", async () => {
    const fetchImpl: typeof fetch = (input, init) => {
      const url = toUrl(input);
      if (url.pathname !== "/forecast") {
        return Promise.resolve(jsonResponse(404, { error: "unexpected route" }));
      }

      return new Promise<Response>((resolve, reject) => {
        const timer = setTimeout(() => {
          resolve(
            jsonResponse(200, {
              timezone: "UTC",
              current_units: {
                temperature_2m: "°C",
                wind_speed_10m: "km/h"
              },
              current: {
                time: "2026-03-10T10:00",
                temperature_2m: 20,
                apparent_temperature: 19.5,
                relative_humidity_2m: 50,
                wind_speed_10m: 7.2,
                wind_direction_10m: 180,
                weather_code: 0
              }
            })
          );
        }, 80);

        init?.signal?.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            const abortError = new Error("The operation was aborted.");
            abortError.name = "AbortError";
            reject(abortError);
          },
          { once: true }
        );
      });
    };

    const config = loadConfig({
      WEATHER_TIMEOUT_MS: "20"
    });
    const service = new WeatherService(config, {
      geocodingBaseUrl: "https://mock.test/geocode",
      forecastBaseUrl: "https://mock.test/forecast",
      fetchImpl,
      retryCount: 0
    });

    const normalizedInput = normalizeToolInput(
      { latitude: 10, longitude: 10 },
      config
    );

    await expect(service.getCurrentWeather(normalizedInput)).rejects.toThrow(
      UpstreamTimeoutError
    );
  });
});
