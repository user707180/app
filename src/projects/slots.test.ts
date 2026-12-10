import { describe, expect, it } from "vitest";
import { makeFile } from "../test/fixtures";
import {
  buildSlotLayout,
  describePosition,
  flattenLayout,
  MAX_SLIDES,
  SLOTS_PER_SLIDE,
} from "./slots";

describe("buildSlotLayout", () => {
  it("shows one empty slide for a project without images", () => {
    const layout = buildSlotLayout([]);
    expect(layout.slides).toHaveLength(1);
    expect(layout.slides[0]?.slots).toHaveLength(SLOTS_PER_SLIDE);
    expect(layout.preview).toEqual([]);
  });

  it("numbers slots continuously across slides", () => {
    const [first, second] = buildSlotLayout([], 2).slides;
    expect(first?.firstPosition).toBe(1);
    expect(first?.lastPosition).toBe(SLOTS_PER_SLIDE);
    expect(second?.firstPosition).toBe(SLOTS_PER_SLIDE + 1);
    expect(second?.slots[0]?.position).toBe(SLOTS_PER_SLIDE + 1);
  });

  it("creates the slides that hold images, gaps included", () => {
    const layout = buildSlotLayout([makeFile(1, 1), makeFile(2, 30)]);
    expect(layout.slides).toHaveLength(3); // position 30 is on slide 3
  });

  it("puts images at the end of a slide on that slide, not the next", () => {
    expect(buildSlotLayout([makeFile(1, SLOTS_PER_SLIDE)]).slides).toHaveLength(
      1,
    );
    expect(
      buildSlotLayout([makeFile(1, SLOTS_PER_SLIDE + 1)]).slides,
    ).toHaveLength(2);
  });

  it("lets minSlides extend the grid but never shrink it", () => {
    const files = [makeFile(1, 25)]; // needs 3 slides
    expect(buildSlotLayout(files, 5).slides).toHaveLength(5);
    expect(buildSlotLayout(files, 1).slides).toHaveLength(3);
  });

  it("keeps preview images (position 0) out of the slides", () => {
    const layout = buildSlotLayout([makeFile(1, 0), makeFile(2, 1)]);
    expect(layout.preview.map((file) => file.id)).toEqual([1]);
    expect(layout.slides[0]?.slots[0]?.files.map((file) => file.id)).toEqual([
      2,
    ]);
  });

  it("flags slots that hold more than one image", () => {
    const layout = buildSlotLayout([makeFile(1, 3), makeFile(2, 3)]);
    expect(layout.hasDuplicates).toBe(true);
    expect(layout.slides[0]?.slots[2]?.files).toHaveLength(2);
    expect(buildSlotLayout([makeFile(1, 3)]).hasDuplicates).toBe(false);
  });

  it("moves absurd positions out of the grid instead of rendering thousands of slots", () => {
    const layout = buildSlotLayout([makeFile(1, 65535)]);
    expect(layout.overflow).toHaveLength(1);
    expect(layout.slides.length).toBeLessThanOrEqual(MAX_SLIDES);
  });
});

describe("flattenLayout", () => {
  it("lists preview first, then slots in order", () => {
    const layout = buildSlotLayout([
      makeFile(1, 14),
      makeFile(2, 0),
      makeFile(3, 2),
    ]);
    expect(flattenLayout(layout).map((file) => file.id)).toEqual([2, 3, 1]);
  });
});

describe("describePosition", () => {
  it("names previews and slots", () => {
    expect(describePosition(0)).toBe("Preview");
    expect(describePosition(7)).toBe("Slot 7");
  });
});
