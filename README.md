# weather-mcp

A TypeScript MCP server for weather lookup via Open-Meteo over `stdio`.

## Features

- Two MCP tools:
- `get_current_weather`
- `get_weather_forecast` (fixed 3-day forecast)
- Location input supports either:
- `query` (city/address string), or
- `latitude` + `longitude`
- Defaults to Chinese + metric, with per-request overrides.
- No API key required.

## Requirements

- Node.js `>=20.11.1`
- npm `>=10`

## Install

```bash
npm install
```

## Build and Run

```bash
npm run build
npm start
```

For local development:

```bash
npm run dev
```

## Configuration

Environment variables:

- `WEATHER_DEFAULT_LANG` (`zh` or `en`, default: `zh`)
- `WEATHER_DEFAULT_TEMPERATURE_UNIT` (`celsius` or `fahrenheit`, default: `celsius`)
- `WEATHER_DEFAULT_WIND_SPEED_UNIT` (`kmh`, `ms`, `mph`, `kn`, default: `kmh`)
- `WEATHER_TIMEOUT_MS` (default: `8000`)

## Tool Inputs

Both tools accept:

- `query?: string`
- `latitude?: number`
- `longitude?: number`
- `lang?: "zh" | "en"`
- `temperature_unit?: "celsius" | "fahrenheit"`
- `wind_speed_unit?: "kmh" | "ms" | "mph" | "kn"`
- `timezone?: string`

Validation rules:

- Provide either `query` OR `latitude` + `longitude`.
- If using coordinates, both `latitude` and `longitude` are required.

## MCP Client Example (stdio)

Example MCP config entry:

```json
{
  "mcpServers": {
    "weather": {
      "command": "node",
      "args": ["/absolute/path/to/weatherMCP/dist/index.js"],
      "env": {
        "WEATHER_DEFAULT_LANG": "zh"
      }
    }
  }
}
```

## Testing

```bash
npm test
```

