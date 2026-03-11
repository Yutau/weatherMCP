import {
  isSupportedLang,
  isSupportedTemperatureUnit,
  isSupportedWindSpeedUnit,
  SupportedLang,
  TemperatureUnit,
  WindSpeedUnit
} from "./types.js";

const DEFAULT_TIMEOUT_MS = 8_000;

export interface WeatherConfig {
  defaultLang: SupportedLang;
  defaultTemperatureUnit: TemperatureUnit;
  defaultWindSpeedUnit: WindSpeedUnit;
  timeoutMs: number;
}

function readTimeoutMs(value: string | undefined): number {
  if (!value) {
    return DEFAULT_TIMEOUT_MS;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_TIMEOUT_MS;
  }

  return parsed;
}

export function loadConfig(
  env: NodeJS.ProcessEnv = process.env
): WeatherConfig {
  const langValue = env.WEATHER_DEFAULT_LANG?.trim().toLowerCase();
  const temperatureValue = env.WEATHER_DEFAULT_TEMPERATURE_UNIT
    ?.trim()
    .toLowerCase();
  const windSpeedValue = env.WEATHER_DEFAULT_WIND_SPEED_UNIT
    ?.trim()
    .toLowerCase();

  return {
    defaultLang: langValue && isSupportedLang(langValue) ? langValue : "zh",
    defaultTemperatureUnit:
      temperatureValue && isSupportedTemperatureUnit(temperatureValue)
        ? temperatureValue
        : "celsius",
    defaultWindSpeedUnit:
      windSpeedValue && isSupportedWindSpeedUnit(windSpeedValue)
        ? windSpeedValue
        : "kmh",
    timeoutMs: readTimeoutMs(env.WEATHER_TIMEOUT_MS)
  };
}

