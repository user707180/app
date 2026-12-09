import { beforeEach, describe, expect, it } from "vitest";
import { readStoredTheme, resolveTheme, storeTheme } from "./theme";

describe("theme", () => {
  beforeEach(() => localStorage.clear());

  it("follows the system setting when set to system", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("lets an explicit choice override the system", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("defaults to system when nothing (or junk) is stored", () => {
    expect(readStoredTheme()).toBe("system");
    localStorage.setItem("theme", "purple");
    expect(readStoredTheme()).toBe("system");
  });

  it("remembers the stored choice", () => {
    storeTheme("dark");
    expect(readStoredTheme()).toBe("dark");
  });
});
