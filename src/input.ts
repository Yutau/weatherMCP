import { WeatherConfig } from "./config.js";
import { UserInputError } from "./errors.js";
import {
  isSupportedLang,
  isSupportedTemperatureUnit,
  isSupportedWindSpeedUnit,
  NormalizedWeatherRequest,
  SupportedLang,
  TemperatureUnit,
  WeatherToolInput,
  WindSpeedUnit
} from "./types.js";

function normalizeLang(
  value: string | undefined,
  fallback: SupportedLang
): SupportedLang {
  if (value === undefined) {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();
  if (!isSupportedLang(normalized)) {
    throw new UserInputError(
      "Invalid `lang`. Supported values: zh, en."
    );
  }

  return normalized;
}

function normalizeTemperatureUnit(
  value: string | undefined,
  fallback: TemperatureUnit
): TemperatureUnit {
  if (value === undefined) {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();
  if (!isSupportedTemperatureUnit(normalized)) {
    throw new UserInputError(
      "Invalid `temperature_unit`. Supported values: celsius, fahrenheit."
    );
  }

  return normalized;
}

function normalizeWindSpeedUnit(
  value: string | undefined,
  fallback: WindSpeedUnit
): WindSpeedUnit {
  if (value === undefined) {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();
  if (!isSupportedWindSpeedUnit(normalized)) {
    throw new UserInputError(
      "Invalid `wind_speed_unit`. Supported values: kmh, ms, mph, kn."
    );
  }

  return normalized;
}

export function normalizeToolInput(
  input: WeatherToolInput,
  config: WeatherConfig
): NormalizedWeatherRequest {
  const query = input.query?.trim();
  const hasQuery = Boolean(query);
  const hasLatitude = input.latitude !== undefined;
  const hasLongitude = input.longitude !== undefined;
  const hasCoordinateInput = hasLatitude || hasLongitude;

  if (!hasQuery && !hasCoordinateInput) {
    throw new UserInputError(
      "Provide either `query` or both `latitude` and `longitude`."
    );
  }

  if (hasQuery && hasCoordinateInput) {
    throw new UserInputError(
      "Provide either `query` or coordinates, not both."
    );
  }

  if (hasLatitude !== hasLongitude) {
    throw new UserInputError(
      "When using coordinates, both `latitude` and `longitude` are required."
    );
  }

  if (hasLatitude && (input.latitude as number) > 90) {
    throw new UserInputError("`latitude` must be <= 90.");
  }

  if (hasLatitude && (input.latitude as number) < -90) {
    throw new UserInputError("`latitude` must be >= -90.");
  }

  if (hasLongitude && (input.longitude as number) > 180) {
    throw new UserInputError("`longitude` must be <= 180.");
  }

  if (hasLongitude && (input.longitude as number) < -180) {
    throw new UserInputError("`longitude` must be >= -180.");
  }

  const lang = normalizeLang(input.lang, config.defaultLang);
  const temperatureUnit = normalizeTemperatureUnit(
    input.temperature_unit,
    config.defaultTemperatureUnit
  );
  const windSpeedUnit = normalizeWindSpeedUnit(
    input.wind_speed_unit,
    config.defaultWindSpeedUnit
  );
  const timezone = input.timezone?.trim() || "auto";

  if (hasQuery) {
    return {
      location: {
        kind: "query",
        query: query as string
      },
      lang,
      temperatureUnit,
      windSpeedUnit,
      timezone
    };
  }

  return {
    location: {
      kind: "coordinates",
      latitude: input.latitude as number,
      longitude: input.longitude as number
    },
    lang,
    temperatureUnit,
    windSpeedUnit,
    timezone
  };
}

