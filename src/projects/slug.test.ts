import { describe, expect, it } from "vitest";
import { sanitizeSlug, slugify, SLUG_MAX_LENGTH, validateSlug } from "./slug";

describe("slugify", () => {
  it("keeps only lowercase letters and digits", () => {
    expect(slugify("My Café 2026!")).toBe("mycafe2026");
    expect(slugify("  Hello-World_v2  ")).toBe("helloworldv2");
  });

  it("caps the length at the API limit", () => {
    expect(slugify("a".repeat(80))).toHaveLength(SLUG_MAX_LENGTH);
  });

  it("returns an empty string when nothing usable is left", () => {
    expect(slugify("!!! ???")).toBe("");
  });
});

describe("sanitizeSlug", () => {
  it("drops disallowed characters but keeps the user's casing", () => {
    expect(sanitizeSlug("My-Slug 1")).toBe("MySlug1");
  });
});

describe("validateSlug", () => {
  it("accepts a normal slug", () => {
    expect(validateSlug("myproject")).toBeNull();
  });

  it("rejects an empty slug", () => {
    expect(validateSlug("")).not.toBeNull();
  });

  it("rejects the slug the router needs for the create page", () => {
    expect(validateSlug("new")).toMatch(/reserved/i);
    expect(validateSlug("New")).toMatch(/reserved/i);
  });
});
