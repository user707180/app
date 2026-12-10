import { describe, expect, it } from "vitest";
import { MAX_FILE_BYTES, validateFile } from "./validation";

const file = (name: string, size = 1000, type = "image/jpeg") => ({
  name,
  size,
  type,
});

describe("validateFile", () => {
  it("accepts the allowed image types", () => {
    expect(validateFile(file("a.jpg"))).toBeNull();
    expect(validateFile(file("a.JPEG"))).toBeNull();
    expect(validateFile(file("a.png", 10, "image/png"))).toBeNull();
    expect(validateFile(file("a.gif", 10, "image/gif"))).toBeNull();
    expect(validateFile(file("a.webp", 10, "image/webp"))).toBeNull();
  });

  it("accepts a valid extension when the system reports no MIME type", () => {
    expect(validateFile(file("a.webp", 10, ""))).toBeNull();
  });

  it("rejects other file types", () => {
    expect(validateFile(file("notes.txt", 10, "text/plain"))).toMatch(
      /only jpg/i,
    );
    expect(validateFile(file("drawing.svg", 10, "image/svg+xml"))).toMatch(
      /only jpg/i,
    );
    expect(validateFile(file("jpg"))).toMatch(/only jpg/i); // no extension at all
    expect(validateFile(file("fake.jpg", 10, "application/pdf"))).toMatch(
      /only jpg/i,
    );
  });

  it("rejects empty files", () => {
    expect(validateFile(file("a.jpg", 0))).toMatch(/empty/i);
  });

  it("allows exactly 5 MB but not a byte more", () => {
    expect(validateFile(file("a.jpg", MAX_FILE_BYTES))).toBeNull();
    expect(validateFile(file("a.jpg", MAX_FILE_BYTES + 1))).toMatch(
      /larger than 5 mb/i,
    );
  });
});
