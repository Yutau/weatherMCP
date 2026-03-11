import { SupportedLang } from "./types.js";

const WEATHER_CODE_MAP: Record<number, { zh: string; en: string }> = {
  0: { zh: "晴朗", en: "Clear sky" },
  1: { zh: "大部晴朗", en: "Mainly clear" },
  2: { zh: "多云", en: "Partly cloudy" },
  3: { zh: "阴天", en: "Overcast" },
  45: { zh: "有雾", en: "Fog" },
  48: { zh: "冻雾", en: "Depositing rime fog" },
  51: { zh: "毛毛雨", en: "Light drizzle" },
  53: { zh: "中等毛毛雨", en: "Moderate drizzle" },
  55: { zh: "强毛毛雨", en: "Dense drizzle" },
  56: { zh: "轻冻毛毛雨", en: "Light freezing drizzle" },
  57: { zh: "强冻毛毛雨", en: "Dense freezing drizzle" },
  61: { zh: "小雨", en: "Slight rain" },
  63: { zh: "中雨", en: "Moderate rain" },
  65: { zh: "大雨", en: "Heavy rain" },
  66: { zh: "轻冻雨", en: "Light freezing rain" },
  67: { zh: "强冻雨", en: "Heavy freezing rain" },
  71: { zh: "小雪", en: "Slight snow" },
  73: { zh: "中雪", en: "Moderate snow" },
  75: { zh: "大雪", en: "Heavy snow" },
  77: { zh: "雪粒", en: "Snow grains" },
  80: { zh: "阵雨", en: "Slight rain showers" },
  81: { zh: "中等阵雨", en: "Moderate rain showers" },
  82: { zh: "强阵雨", en: "Violent rain showers" },
  85: { zh: "阵雪", en: "Slight snow showers" },
  86: { zh: "强阵雪", en: "Heavy snow showers" },
  95: { zh: "雷暴", en: "Thunderstorm" },
  96: { zh: "雷暴伴小冰雹", en: "Thunderstorm with slight hail" },
  99: { zh: "雷暴伴大冰雹", en: "Thunderstorm with heavy hail" }
};

export function weatherCodeToDescription(
  code: number,
  lang: SupportedLang
): string {
  const entry = WEATHER_CODE_MAP[code];
  if (!entry) {
    return lang === "zh"
      ? `未知天气（代码 ${code}）`
      : `Unknown weather (code ${code})`;
  }

  return entry[lang];
}

