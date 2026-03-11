import { describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config.js";
import { UserInputError } from "../../src/errors.js";
import { normalizeToolInput } from "../../src/input.js";

describe("normalizeToolInput - location validation", () => {
  const config = loadConfig();

  it("rejects when query and coordinates are both provided", () => {
    expect(() =>
      normalizeToolInput(
        {
          query: "Shanghai",
          latitude: 31.23,
          longitude: 121.47
        },
        config
      )
    ).toThrow(UserInputError);
  });

  it("rejects when no location input is provided", () => {
    expect(() => normalizeToolInput({}, config)).toThrow(UserInputError);
  });

  it("rejects when only one coordinate is provided", () => {
    expect(() =>
      normalizeToolInput(
        {
          latitude: 31.23
        },
        config
      )
    ).toThrow(UserInputError);
  });
});

