#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { toToolErrorMessage } from "./errors.js";
import { formatCurrentWeatherText, formatForecastText } from "./formatters.js";
import { normalizeToolInput } from "./input.js";
import {
  currentWeatherOutputSchema,
  weatherForecastOutputSchema,
  weatherToolInputSchema
} from "./schemas.js";
import { WeatherService } from "./weatherService.js";

const server = new McpServer({
  name: "weather-mcp",
  version: "0.1.0"
});

const config = loadConfig();
const weatherService = new WeatherService(config);

server.registerTool(
  "get_current_weather",
  {
    description:
      "Get current weather by city/address (`query`) or by `latitude` + `longitude`.",
    inputSchema: weatherToolInputSchema,
    outputSchema: currentWeatherOutputSchema
  },
  async (args) => {
    try {
      const normalizedInput = normalizeToolInput(args, config);
      const result = await weatherService.getCurrentWeather(normalizedInput);
      return {
        content: [
          {
            type: "text",
            text: formatCurrentWeatherText(result, normalizedInput.lang)
          }
        ],
        structuredContent: result as unknown as Record<string, unknown>
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: toToolErrorMessage(error) }]
      };
    }
  }
);

server.registerTool(
  "get_weather_forecast",
  {
    description:
      "Get 3-day weather forecast by city/address (`query`) or by `latitude` + `longitude`.",
    inputSchema: weatherToolInputSchema,
    outputSchema: weatherForecastOutputSchema
  },
  async (args) => {
    try {
      const normalizedInput = normalizeToolInput(args, config);
      const result = await weatherService.getWeatherForecast(normalizedInput);
      return {
        content: [
          {
            type: "text",
            text: formatForecastText(result, normalizedInput.lang)
          }
        ],
        structuredContent: result as unknown as Record<string, unknown>
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: toToolErrorMessage(error) }]
      };
    }
  }
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("weather-mcp server is running on stdio");
}

main().catch((error) => {
  console.error("weather-mcp server failed to start:", error);
  process.exit(1);
});
