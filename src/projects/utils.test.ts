import { describe, expect, it } from "vitest";
import { formatDate, imageCountLabel, parsePage } from "./utils";

describe("parsePage", () => {
  it("treats anything that isn't a positive whole number as page 1", () => {
    expect(parsePage(null)).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-3")).toBe(1);
    expect(parsePage("2.5")).toBe(1);
  });

  it("reads a valid page", () => {
    expect(parsePage("3")).toBe(3);
  });
});

describe("imageCountLabel", () => {
  it("pluralizes", () => {
    expect(imageCountLabel(1)).toBe("1 image");
    expect(imageCountLabel(0)).toBe("0 images");
    expect(imageCountLabel(12)).toBe("12 images");
  });
});

describe("formatDate", () => {
  it("shows a dash for an invalid date", () => {
    expect(formatDate("not a date")).toBe("—");
  });
});
