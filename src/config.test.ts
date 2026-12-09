import { describe, expect, it } from "vitest";
import { parseConfig } from "./config";

describe("parseConfig", () => {
  it("accepts a valid URL and strips trailing slashes", () => {
    expect(
      parseConfig({ apiBaseUrl: "https://api.example.com/api/v1/" }),
    ).toEqual({
      apiBaseUrl: "https://api.example.com/api/v1",
    });
  });

  it.each([
    null,
    "text",
    {},
    { apiBaseUrl: 5 },
    { apiBaseUrl: "api.example.com" },
  ])("rejects invalid config %j", (raw) => {
    expect(() => parseConfig(raw)).toThrow();
  });
});
