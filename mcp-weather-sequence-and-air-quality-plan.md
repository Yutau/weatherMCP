# MCP Client 到 Open-Meteo 时序图 + 新增空气质量工具改造步骤

## 时序图（现有天气工具）

```mermaid
sequenceDiagram
  autonumber
  participant Client as MCP Client
  participant Entry as weather-mcp (index.ts)
  participant Input as normalizeToolInput
  participant Service as WeatherService
  participant Geo as Open-Meteo Geocoding API
  participant Forecast as Open-Meteo Forecast API

  Client->>Entry: tool call: get_current_weather(args)
  Entry->>Input: normalizeToolInput(args, config)
  Input-->>Entry: NormalizedWeatherRequest
  Entry->>Service: getCurrentWeather(request)

  alt request.location.kind == "query"
    Service->>Geo: GET /v1/search?name=...&count=1&language=...
    Geo-->>Service: geocoding JSON (results[0])
  else request.location.kind == "coordinates"
    Service-->>Service: 直接使用 latitude/longitude 构建 resolved_location
  end

  Service->>Forecast: GET /v1/forecast?latitude&longitude&timezone&current=...
  Forecast-->>Service: current weather JSON
  Service-->>Entry: CurrentWeatherOutput (含 weather_description)
  Entry-->>Client: content(text) + structuredContent(JSON)

  opt 429/5xx/timeout/非法JSON
    Forecast--xService: error
    Service-->>Entry: throw WeatherMcpError
    Entry-->>Client: isError=true + message
  end
```

关键代码阅读顺序：

1. `src/index.ts`
2. `src/input.ts`
3. `src/weatherService.ts`
4. `src/formatters.ts`
5. `src/errors.ts`

## 新增第 3 个工具（空气质量）的落地改造步骤

1. 明确工具契约（先定输入/输出）
   - 复用现有位置输入（`query` 或 `latitude+longitude`），减少客户端改动。
   - 新工具名建议：`get_current_air_quality`。
   - 先做最小输出字段：`us_aqi`、`pm2_5`、`pm10`、`ozone`、`observation_time`、`aqi_level`。

2. 扩展类型定义
   - 在 `src/types.ts` 新增 `CurrentAirQualityOutput`。
   - 顶层结构建议与天气输出保持一致：`source`、`resolved_location`、`units`、`current`。

3. 扩展 MCP 输出 schema
   - 在 `src/schemas.ts` 新增 `currentAirQualityOutputSchema`。
   - 输入 schema 可复用 `weatherToolInputSchema`，除非需要空气质量特有参数。

4. 在服务层新增空气质量请求
   - 在 `src/weatherService.ts` 增加 `AIR_QUALITY_API_URL` 和 `getCurrentAirQuality()`。
   - 调用路径沿用现有流程：`resolveLocation()` -> `fetchJsonWithRetry()` -> Zod `safeParse()`。
   - 复用现有超时、重试、错误收敛机制。

5. 新增 AQI 分级映射
   - 新建 `src/airQualityLevels.ts`，把 `us_aqi` 映射到中英文等级文案（如 Good/Moderate 等）。
   - 设计方式可参考 `src/weatherCodes.ts`。

6. 新增文本 formatter
   - 在 `src/formatters.ts` 新增 `formatAirQualityText()`。
   - 保持与天气工具一致的文本输出风格（中英文、多行摘要）。

7. 在 MCP 入口注册第 3 个工具
   - 在 `src/index.ts` 增加 `server.registerTool("get_current_air_quality", ...)`。
   - handler 结构与现有工具一致：
     - `normalizeToolInput(args, config)`
     - `weatherService.getCurrentAirQuality(...)`
     - `formatAirQualityText(...)`
     - `catch -> toToolErrorMessage(...)`

8. 补齐测试
   - 单测：新增 `test/unit/air-quality-level.test.ts`（AQI 分级映射）。
   - 集成测：在 `test/integration/weather-service.integration.test.ts` 增加空气质量场景：
     - query 路径（含 geocoding）
     - coordinates 路径（不走 geocoding）
     - 5xx 重试
     - timeout
     - 上游 schema 不匹配时抛错

9. 更新文档与回归验证
   - 更新 `README.md` 的工具列表和示例。
   - 回归命令：
     - `npm run typecheck`
     - `npm test`
     - `npm run build`

