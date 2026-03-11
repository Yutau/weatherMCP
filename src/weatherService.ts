import * as z from "zod/v4";
import { WeatherConfig } from "./config.js";
import {
  LocationNotFoundError,
  UpstreamRequestError,
  UpstreamResponseError,
  UpstreamTimeoutError
} from "./errors.js";
import {
  CurrentWeatherOutput,
  NormalizedWeatherRequest,
  ResolvedLocation,
  WeatherForecastOutput,
  WindSpeedUnit
} from "./types.js";
import { weatherCodeToDescription } from "./weatherCodes.js";

const GEOCODING_API_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_API_URL = "https://api.open-meteo.com/v1/forecast";

const geocodingResponseSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        admin1: z.string().optional(),
        country: z.string().optional(),
        timezone: z.string().optional()
      })
    )
    .optional()
});

const currentWeatherResponseSchema = z.object({
  timezone: z.string().optional(),
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    relative_humidity_2m: z.number(),
    wind_speed_10m: z.number(),
    wind_direction_10m: z.number(),
    weather_code: z.number()
  }),
  current_units: z.object({
    temperature_2m: z.string(),
    wind_speed_10m: z.string()
  })
});

const weatherForecastResponseSchema = z.object({
  timezone: z.string().optional(),
  daily: z.object({
    time: z.array(z.string()).min(3),
    weather_code: z.array(z.number()).min(3),
    temperature_2m_max: z.array(z.number()).min(3),
    temperature_2m_min: z.array(z.number()).min(3),
    precipitation_probability_max: z.array(z.number()).min(3)
  }),
  daily_units: z.object({
    temperature_2m_max: z.string()
  })
});

export interface WeatherServiceOptions {
  geocodingBaseUrl?: string;
  forecastBaseUrl?: string;
  fetchImpl?: typeof fetch;
  retryCount?: number;
  retryDelayMs?: number;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function isTransientStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status < 600);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function windUnitSymbol(unit: WindSpeedUnit): string {
  switch (unit) {
    case "kmh":
      return "km/h";
    case "ms":
      return "m/s";
    case "mph":
      return "mph";
    case "kn":
      return "kn";
  }
}

export class WeatherService {
  private readonly geocodingBaseUrl: string;
  private readonly forecastBaseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly retryCount: number;
  private readonly retryDelayMs: number;

  constructor(
    private readonly config: WeatherConfig,
    options: WeatherServiceOptions = {}
  ) {
    this.geocodingBaseUrl = options.geocodingBaseUrl ?? GEOCODING_API_URL;
    this.forecastBaseUrl = options.forecastBaseUrl ?? FORECAST_API_URL;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.retryCount = options.retryCount ?? 1;
    this.retryDelayMs = options.retryDelayMs ?? 200;
  }

  private async fetchJsonWithRetry<T>(url: URL): Promise<T> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= this.retryCount; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        this.config.timeoutMs
      );

      try {
        const response = await this.fetchImpl(url, {
          signal: controller.signal
        });

        if (!response.ok) {
          if (isTransientStatus(response.status) && attempt < this.retryCount) {
            await sleep(this.retryDelayMs);
            continue;
          }

          throw new UpstreamRequestError(
            `Weather provider request failed with status ${response.status}.`
          );
        }

        let payload: unknown;
        try {
          payload = await response.json();
        } catch (error) {
          throw new UpstreamResponseError(
            "Weather provider returned invalid JSON.",
            { cause: error }
          );
        }

        return payload as T;
      } catch (error) {
        lastError = error;

        if (isAbortError(error)) {
          if (attempt < this.retryCount) {
            await sleep(this.retryDelayMs);
            continue;
          }

          throw new UpstreamTimeoutError(
            `Weather provider request timed out after ${this.config.timeoutMs}ms.`,
            { cause: error }
          );
        }

        if (error instanceof UpstreamRequestError) {
          throw error;
        }

        if (error instanceof UpstreamResponseError) {
          throw error;
        }

        if (attempt < this.retryCount) {
          await sleep(this.retryDelayMs);
          continue;
        }

        throw new UpstreamRequestError("Unable to reach weather provider.", {
          cause: error
        });
      } finally {
        clearTimeout(timeout);
      }
    }

    throw new UpstreamRequestError("Unable to reach weather provider.", {
      cause: lastError
    });
  }

  private async resolveLocation(
    request: NormalizedWeatherRequest
  ): Promise<ResolvedLocation> {
    if (request.location.kind === "coordinates") {
      return {
        name: `${request.location.latitude.toFixed(4)},${request.location.longitude.toFixed(4)}`,
        admin1: null,
        country: null,
        latitude: request.location.latitude,
        longitude: request.location.longitude,
        timezone: request.timezone === "auto" ? null : request.timezone
      };
    }

    const url = new URL(this.geocodingBaseUrl);
    url.searchParams.set("name", request.location.query);
    url.searchParams.set("count", "1");
    url.searchParams.set("language", request.lang);
    url.searchParams.set("format", "json");

    const payload = await this.fetchJsonWithRetry<unknown>(url);
    const parsed = geocodingResponseSchema.safeParse(payload);

    if (!parsed.success) {
      throw new UpstreamResponseError(
        `Weather provider geocoding response is invalid: ${parsed.error.issues[0]?.message ?? "unknown schema issue"}.`
      );
    }

    const firstResult = parsed.data.results?.[0];
    if (!firstResult) {
      throw new LocationNotFoundError(
        `No location matched query "${request.location.query}".`
      );
    }

    return {
      name: firstResult.name,
      admin1: firstResult.admin1 ?? null,
      country: firstResult.country ?? null,
      latitude: firstResult.latitude,
      longitude: firstResult.longitude,
      timezone: firstResult.timezone ?? null
    };
  }

  async getCurrentWeather(
    request: NormalizedWeatherRequest
  ): Promise<CurrentWeatherOutput> {
    const location = await this.resolveLocation(request);
    const url = new URL(this.forecastBaseUrl);
    url.searchParams.set("latitude", String(location.latitude));
    url.searchParams.set("longitude", String(location.longitude));
    url.searchParams.set("timezone", request.timezone);
    url.searchParams.set("temperature_unit", request.temperatureUnit);
    url.searchParams.set("wind_speed_unit", request.windSpeedUnit);
    url.searchParams.set(
      "current",
      "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code"
    );

    const payload = await this.fetchJsonWithRetry<unknown>(url);
    const parsed = currentWeatherResponseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new UpstreamResponseError(
        `Weather provider current weather response is invalid: ${parsed.error.issues[0]?.message ?? "unknown schema issue"}.`
      );
    }

    const data = parsed.data;
    return {
      source: "open-meteo",
      resolved_location: {
        ...location,
        timezone: location.timezone ?? data.timezone ?? null
      },
      units: {
        temperature_unit: request.temperatureUnit,
        temperature_symbol: data.current_units.temperature_2m,
        wind_speed_unit: request.windSpeedUnit,
        wind_speed_symbol: data.current_units.wind_speed_10m
      },
      current: {
        observation_time: data.current.time,
        temperature: data.current.temperature_2m,
        apparent_temperature: data.current.apparent_temperature,
        relative_humidity: data.current.relative_humidity_2m,
        wind_speed: data.current.wind_speed_10m,
        wind_direction: data.current.wind_direction_10m,
        weather_code: data.current.weather_code,
        weather_description: weatherCodeToDescription(
          data.current.weather_code,
          request.lang
        )
      }
    };
  }

  async getWeatherForecast(
    request: NormalizedWeatherRequest
  ): Promise<WeatherForecastOutput> {
    const location = await this.resolveLocation(request);
    const url = new URL(this.forecastBaseUrl);
    url.searchParams.set("latitude", String(location.latitude));
    url.searchParams.set("longitude", String(location.longitude));
    url.searchParams.set("timezone", request.timezone);
    url.searchParams.set("temperature_unit", request.temperatureUnit);
    url.searchParams.set("wind_speed_unit", request.windSpeedUnit);
    url.searchParams.set("forecast_days", "3");
    url.searchParams.set(
      "daily",
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
    );

    const payload = await this.fetchJsonWithRetry<unknown>(url);
    const parsed = weatherForecastResponseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new UpstreamResponseError(
        `Weather provider forecast response is invalid: ${parsed.error.issues[0]?.message ?? "unknown schema issue"}.`
      );
    }

    const data = parsed.data;

    const forecastDays = data.daily.time.slice(0, 3).map((date, index) => {
      const weatherCode = data.daily.weather_code[index];
      return {
        date,
        temperature_max: data.daily.temperature_2m_max[index],
        temperature_min: data.daily.temperature_2m_min[index],
        precipitation_probability_max:
          data.daily.precipitation_probability_max[index],
        weather_code: weatherCode,
        weather_description: weatherCodeToDescription(weatherCode, request.lang)
      };
    });

    return {
      source: "open-meteo",
      resolved_location: {
        ...location,
        timezone: location.timezone ?? data.timezone ?? null
      },
      units: {
        temperature_unit: request.temperatureUnit,
        temperature_symbol: data.daily_units.temperature_2m_max,
        wind_speed_unit: request.windSpeedUnit,
        wind_speed_symbol: windUnitSymbol(request.windSpeedUnit)
      },
      forecast_days: forecastDays
    };
  }
}

