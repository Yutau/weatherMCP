import { CurrentWeatherOutput, SupportedLang, WeatherForecastOutput } from "./types.js";

function formatLocationName(locationName: string, lang: SupportedLang): string {
  return lang === "zh" ? `${locationName}` : locationName;
}

export function formatCurrentWeatherText(
  output: CurrentWeatherOutput,
  lang: SupportedLang
): string {
  const location = formatLocationName(output.resolved_location.name, lang);
  const unit = output.units.temperature_symbol;
  const windUnit = output.units.wind_speed_symbol;

  if (lang === "zh") {
    return [
      `${location} 当前天气`,
      `温度: ${output.current.temperature}${unit}`,
      `体感: ${output.current.apparent_temperature}${unit}`,
      `湿度: ${output.current.relative_humidity}%`,
      `风速: ${output.current.wind_speed}${windUnit}`,
      `风向: ${output.current.wind_direction}°`,
      `天气: ${output.current.weather_description}`,
      `观测时间: ${output.current.observation_time}`
    ].join("\n");
  }

  return [
    `Current weather for ${location}`,
    `Temperature: ${output.current.temperature}${unit}`,
    `Feels like: ${output.current.apparent_temperature}${unit}`,
    `Humidity: ${output.current.relative_humidity}%`,
    `Wind speed: ${output.current.wind_speed}${windUnit}`,
    `Wind direction: ${output.current.wind_direction}°`,
    `Condition: ${output.current.weather_description}`,
    `Observation time: ${output.current.observation_time}`
  ].join("\n");
}

export function formatForecastText(
  output: WeatherForecastOutput,
  lang: SupportedLang
): string {
  const location = formatLocationName(output.resolved_location.name, lang);
  const tempUnit = output.units.temperature_symbol;

  if (lang === "zh") {
    const days = output.forecast_days.map((day) => {
      return `${day.date}: ${day.weather_description}, ${day.temperature_min}${tempUnit} - ${day.temperature_max}${tempUnit}, 降水概率 ${day.precipitation_probability_max}%`;
    });

    return [`${location} 未来 3 天预报`, ...days].join("\n");
  }

  const days = output.forecast_days.map((day) => {
    return `${day.date}: ${day.weather_description}, ${day.temperature_min}${tempUnit} - ${day.temperature_max}${tempUnit}, precipitation probability ${day.precipitation_probability_max}%`;
  });

  return [`3-day forecast for ${location}`, ...days].join("\n");
}

