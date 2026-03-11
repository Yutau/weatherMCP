export type WeatherErrorCode =
  | "INVALID_INPUT"
  | "LOCATION_NOT_FOUND"
  | "UPSTREAM_REQUEST_FAILED"
  | "UPSTREAM_TIMEOUT"
  | "UPSTREAM_RESPONSE_INVALID";

export class WeatherMcpError extends Error {
  constructor(
    public readonly code: WeatherErrorCode,
    message: string,
    options?: { cause?: unknown }
  ) {
    super(message);
    this.name = "WeatherMcpError";
    if (options?.cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = options.cause;
    }
  }
}

export class UserInputError extends WeatherMcpError {
  constructor(message: string) {
    super("INVALID_INPUT", message);
    this.name = "UserInputError";
  }
}

export class LocationNotFoundError extends WeatherMcpError {
  constructor(message: string) {
    super("LOCATION_NOT_FOUND", message);
    this.name = "LocationNotFoundError";
  }
}

export class UpstreamRequestError extends WeatherMcpError {
  constructor(message: string, options?: { cause?: unknown }) {
    super("UPSTREAM_REQUEST_FAILED", message, options);
    this.name = "UpstreamRequestError";
  }
}

export class UpstreamTimeoutError extends WeatherMcpError {
  constructor(message: string, options?: { cause?: unknown }) {
    super("UPSTREAM_TIMEOUT", message, options);
    this.name = "UpstreamTimeoutError";
  }
}

export class UpstreamResponseError extends WeatherMcpError {
  constructor(message: string, options?: { cause?: unknown }) {
    super("UPSTREAM_RESPONSE_INVALID", message, options);
    this.name = "UpstreamResponseError";
  }
}

export function toToolErrorMessage(error: unknown): string {
  if (error instanceof WeatherMcpError) {
    return error.message;
  }

  if (error instanceof Error) {
    return `Unexpected error: ${error.message}`;
  }

  return "Unexpected unknown error.";
}

