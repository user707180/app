import { describe, expect, it } from "vitest";
import { makeFile } from "../test/fixtures";
import { applyPositionChanges, planMove } from "./fileOps";

describe("planMove", () => {
  const files = [makeFile(1, 1), makeFile(2, 2), makeFile(3, 0)];

  it("moves into an empty slot", () => {
    expect(planMove(files, 1, 5)).toEqual({
      kind: "move",
      changes: [{ id: 1, position: 5 }],
    });
  });

  it("swaps with the image that holds the target slot", () => {
    const plan = planMove(files, 1, 2);
    expect(plan?.kind).toBe("swap");
    expect(plan?.changes).toEqual([
      { id: 1, position: 2 },
      { id: 2, position: 1 },
    ]);
  });

  it("moves to the preview without swapping, even if previews exist", () => {
    expect(planMove(files, 1, 0)).toEqual({
      kind: "move",
      changes: [{ id: 1, position: 0 }],
    });
  });

  it("swaps a preview image into a slot, sending the slot's image to the preview", () => {
    const plan = planMove(files, 3, 1);
    expect(plan?.changes).toEqual([
      { id: 3, position: 1 },
      { id: 1, position: 0 },
    ]);
  });

  it("does nothing for the same place, an unknown image, or an impossible slot", () => {
    expect(planMove(files, 1, 1)).toBeNull();
    expect(planMove(files, 99, 5)).toBeNull();
    expect(planMove(files, 1, -1)).toBeNull();
    expect(planMove(files, 1, 2.5)).toBeNull();
    expect(planMove(files, 1, 1_000_000)).toBeNull();
  });
});

describe("applyPositionChanges", () => {
  it("applies the moves and keeps the API's order", () => {
    const result = applyPositionChanges(
      [makeFile(1, 1), makeFile(2, 2)],
      [
        { id: 1, position: 2 },
        { id: 2, position: 1 },
      ],
    );
    expect(result.map((file) => [file.id, file.position])).toEqual([
      [2, 1],
      [1, 2],
    ]);
  });
});
