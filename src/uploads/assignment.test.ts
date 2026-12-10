import { describe, expect, it } from "vitest";
import { makeFile } from "../test/fixtures";
import { isPlaceable, planFreeSlotAssignments } from "./assignment";
import { dropIdForPosition, positionFromDropId } from "./dropIds";
import type { StagedFile } from "./staged";

function staged(id: string, overrides: Partial<StagedFile> = {}): StagedFile {
  return {
    id,
    file: new File(["x"], `${id}.jpg`, { type: "image/jpeg" }),
    previewUrl: `blob:${id}`,
    position: null,
    status: "staged",
    progress: 0,
    error: null,
    ...overrides,
  };
}

describe("planFreeSlotAssignments", () => {
  it("fills the first free slots in tray order", () => {
    const plan = planFreeSlotAssignments([staged("a"), staged("b")], []);
    expect(plan).toEqual([
      { id: "a", position: 1 },
      { id: "b", position: 2 },
    ]);
  });

  it("skips slots taken by uploaded images and by other pending images", () => {
    const plan = planFreeSlotAssignments(
      [staged("a"), staged("b"), staged("pinned", { position: 3 })],
      [makeFile(1, 1), makeFile(2, 2)],
    );
    // 1 and 2 hold uploads, 3 holds a pending image: next free is 4.
    expect(plan).toEqual([
      { id: "a", position: 4 },
      { id: "b", position: 5 },
    ]);
  });

  it("fills gaps before moving on", () => {
    const plan = planFreeSlotAssignments(
      [staged("a")],
      [makeFile(1, 1), makeFile(2, 3)],
    );
    expect(plan).toEqual([{ id: "a", position: 2 }]);
  });

  it("leaves assigned and busy images alone", () => {
    const plan = planFreeSlotAssignments(
      [
        staged("a", { position: 7 }),
        staged("b", { status: "uploading" }),
        staged("c"),
      ],
      [],
    );
    expect(plan).toEqual([{ id: "c", position: 1 }]);
  });
});

describe("isPlaceable", () => {
  it("always allows the preview and refuses taken or out-of-range slots", () => {
    const files = [makeFile(1, 5)];
    expect(isPlaceable(0, files)).toBe(true);
    expect(isPlaceable(4, files)).toBe(true);
    expect(isPlaceable(5, files)).toBe(false);
    expect(isPlaceable(-1, files)).toBe(false);
    expect(isPlaceable(2.5, files)).toBe(false);
    expect(isPlaceable(1_000_000, files)).toBe(false);
  });
});

describe("drop ids", () => {
  it("round-trips positions", () => {
    expect(positionFromDropId(dropIdForPosition(0))).toBe(0);
    expect(positionFromDropId(dropIdForPosition(14))).toBe(14);
  });

  it("ignores ids that aren't ours", () => {
    expect(positionFromDropId("staged-3")).toBeNull();
    expect(positionFromDropId("slot-0")).toBeNull();
    expect(positionFromDropId("slot-abc")).toBeNull();
  });
});
