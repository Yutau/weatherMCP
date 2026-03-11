import * as z from "zod/v4";
import {
  SUPPORTED_LANGS,
  SUPPORTED_TEMPERATURE_UNITS,
  SUPPORTED_WIND_SPEED_UNITS
} from "./types.js";

export const weatherToolInputSchema = {
  query: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe("City name or address. Provide this OR latitude/longitude."),
  latitude: z
    .number()
    .min(-90)
    .max(90)
    .optional()
    .describe("Latitude in decimal degrees (-90 to 90)."),
  longitude: z
    .number()
    .min(-180)
    .max(180)
    .optional()
    .describe("Longitude in decimal degrees (-180 to 180)."),
  lang: z
    .enum(SUPPORTED_LANGS)
    .optional()
    .describe("Response language for weather descriptions."),
  temperature_unit: z
    .enum(SUPPORTED_TEMPERATURE_UNITS)
    .optional()
    .describe("Temperature unit."),
  wind_speed_unit: z
    .enum(SUPPORTED_WIND_SPEED_UNITS)
    .optional()
    .describe("Wind speed unit."),
  timezone: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe("IANA timezone name (e.g. Asia/Shanghai) or auto.")
};

const weatherOutputSourceShape = {
  source: z.literal("open-meteo"),
  resolved_location: z.object({
    name: z.string(),
    admin1: z.string().nullable(),
    country: z.string().nullable(),
    latitude: z.number(),
    longitude: z.number(),
    timezone: z.string().nullable()
  }),
  units: z.object({
    temperature_unit: z.enum(SUPPORTED_TEMPERATURE_UNITS),
    temperature_symbol: z.string(),
    wind_speed_unit: z.enum(SUPPORTED_WIND_SPEED_UNITS),
    wind_speed_symbol: z.string()
  })
};

export const currentWeatherOutputSchema = {
  ...weatherOutputSourceShape,
  current: z.object({
    observation_time: z.string(),
    temperature: z.number(),
    apparent_temperature: z.number(),
    relative_humidity: z.number(),
    wind_speed: z.number(),
    wind_direction: z.number(),
    weather_code: z.number(),
    weather_description: z.string()
  })
};

export const weatherForecastOutputSchema = {
  ...weatherOutputSourceShape,
  forecast_days: z.array(
    z.object({
      date: z.string(),
      temperature_max: z.number(),
      temperature_min: z.number(),
      precipitation_probability_max: z.number(),
      weather_code: z.number(),
      weather_description: z.string()
    })
  )
};

