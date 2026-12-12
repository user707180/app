import { describe, expect, it } from "vitest";
import { validateUsername } from "./username";

describe("validateUsername", () => {
  it("accepts letters, digits and underscore at any case", () => {
    expect(validateUsername("jane")).toBeNull();
    expect(validateUsername("Jane_Doe_99")).toBeNull();
    expect(validateUsername("abc")).toBeNull();
    expect(validateUsername("a".repeat(30))).toBeNull();
  });

  it("enforces the length limits", () => {
    expect(validateUsername("ab")).toMatch(/at least 3/i);
    expect(validateUsername("a".repeat(31))).toMatch(/at most 30/i);
  });

  it("rejects spaces, dots, hyphens, @ and non-Latin letters", () => {
    for (const bad of [
      "jane doe",
      "jane.doe",
      "jane-doe",
      "jane@home",
      "jané",
      "ευα_x",
    ]) {
      expect(validateUsername(bad)).toMatch(
        /only letters, digits and underscore/i,
      );
    }
  });
});
