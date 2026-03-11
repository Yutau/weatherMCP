export const SUPPORTED_LANGS = ["zh", "en"] as const;
export const SUPPORTED_TEMPERATURE_UNITS = ["celsius", "fahrenheit"] as const;
export const SUPPORTED_WIND_SPEED_UNITS = ["kmh", "ms", "mph", "kn"] as const;

export type SupportedLang = (typeof SUPPORTED_LANGS)[number];
export type TemperatureUnit = (typeof SUPPORTED_TEMPERATURE_UNITS)[number];
export type WindSpeedUnit = (typeof SUPPORTED_WIND_SPEED_UNITS)[number];

export interface WeatherToolInput {
  query?: string;
  latitude?: number;
  longitude?: number;
  lang?: SupportedLang;
  temperature_unit?: TemperatureUnit;
  wind_speed_unit?: WindSpeedUnit;
  timezone?: string;
}

export interface QueryLocationInput {
  kind: "query";
  query: string;
}

export interface CoordinatesLocationInput {
  kind: "coordinates";
  latitude: number;
  longitude: number;
}

export type LocationInput = QueryLocationInput | CoordinatesLocationInput;

export interface NormalizedWeatherRequest {
  location: LocationInput;
  lang: SupportedLang;
  temperatureUnit: TemperatureUnit;
  windSpeedUnit: WindSpeedUnit;
  timezone: string;
}

export interface ResolvedLocation {
  name: string;
  admin1: string | null;
  country: string | null;
  latitude: number;
  longitude: number;
  timezone: string | null;
}

export interface WeatherUnits {
  temperature_unit: TemperatureUnit;
  temperature_symbol: string;
  wind_speed_unit: WindSpeedUnit;
  wind_speed_symbol: string;
}

export interface WeatherSourceOutput {
  source: "open-meteo";
  resolved_location: ResolvedLocation;
  units: WeatherUnits;
}

export interface CurrentWeatherOutput extends WeatherSourceOutput {
  current: {
    observation_time: string;
    temperature: number;
    apparent_temperature: number;
    relative_humidity: number;
    wind_speed: number;
    wind_direction: number;
    weather_code: number;
    weather_description: string;
  };
}

export interface ForecastDayOutput {
  date: string;
  temperature_max: number;
  temperature_min: number;
  precipitation_probability_max: number;
  weather_code: number;
  weather_description: string;
}

export interface WeatherForecastOutput extends WeatherSourceOutput {
  forecast_days: ForecastDayOutput[];
}

export function isSupportedLang(value: string): value is SupportedLang {
  return (SUPPORTED_LANGS as readonly string[]).includes(value);
}

export function isSupportedTemperatureUnit(
  value: string
): value is TemperatureUnit {
  return (SUPPORTED_TEMPERATURE_UNITS as readonly string[]).includes(value);
}

export function isSupportedWindSpeedUnit(value: string): value is WindSpeedUnit {
  return (SUPPORTED_WIND_SPEED_UNITS as readonly string[]).includes(value);
}

