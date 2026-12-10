import { describe, expect, it } from "vitest";
import type { StagedFile } from "./staged";
import { uploadReducer } from "./uploadReducer";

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

describe("uploadReducer", () => {
  it("assigns a slot", () => {
    const state = uploadReducer([staged("a")], {
      type: "assign",
      id: "a",
      position: 4,
    });
    expect(state[0]?.position).toBe(4);
  });

  it("refuses a numbered slot that another pending image already holds", () => {
    const start = [staged("a", { position: 4 }), staged("b")];
    const state = uploadReducer(start, {
      type: "assign",
      id: "b",
      position: 4,
    });
    expect(state[1]?.position).toBeNull();
  });

  it("lets several images share the preview (position 0)", () => {
    const start = [staged("a", { position: 0 }), staged("b")];
    const state = uploadReducer(start, {
      type: "assign",
      id: "b",
      position: 0,
    });
    expect(state[1]?.position).toBe(0);
  });

  it("can take an image back out of its slot", () => {
    const state = uploadReducer([staged("a", { position: 2 })], {
      type: "assign",
      id: "a",
      position: null,
    });
    expect(state[0]?.position).toBeNull();
  });

  it("locks busy images", () => {
    const start = [staged("a", { position: 1, status: "uploading" })];
    expect(
      uploadReducer(start, { type: "assign", id: "a", position: 5 })[0]
        ?.position,
    ).toBe(1);
    expect(uploadReducer(start, { type: "remove", id: "a" })).toHaveLength(1);
    expect(uploadReducer(start, { type: "clear" })).toHaveLength(1);
  });

  it("runs an image through queued, uploading and done", () => {
    let state = [staged("a", { position: 1 })];
    state = uploadReducer(state, { type: "queue", ids: ["a"] });
    expect(state[0]?.status).toBe("queued");
    state = uploadReducer(state, { type: "begin", id: "a" });
    state = uploadReducer(state, { type: "progress", id: "a", progress: 60 });
    expect(state[0]).toMatchObject({ status: "uploading", progress: 60 });
    state = uploadReducer(state, { type: "succeed", id: "a" });
    expect(state).toEqual([]);
  });

  it("never queues an image that has no slot", () => {
    const state = uploadReducer([staged("a")], { type: "queue", ids: ["a"] });
    expect(state[0]?.status).toBe("staged");
  });

  it("keeps a failed image and clears the error when it is moved", () => {
    let state = [staged("a", { position: 1, status: "uploading" })];
    state = uploadReducer(state, { type: "fail", id: "a", message: "Nope" });
    expect(state[0]).toMatchObject({ status: "error", error: "Nope" });
    state = uploadReducer(state, { type: "assign", id: "a", position: 2 });
    expect(state[0]).toMatchObject({
      status: "staged",
      error: null,
      position: 2,
    });
  });

  it("resets busy images after a cancel but leaves the rest alone", () => {
    const start = [
      staged("a", { position: 1, status: "queued" }),
      staged("b", { position: 2, status: "error", error: "x" }),
    ];
    const state = uploadReducer(start, { type: "reset", ids: ["a", "b"] });
    expect(state[0]?.status).toBe("staged");
    expect(state[1]?.status).toBe("error");
  });

  it("clears everything that isn't busy", () => {
    const start = [staged("a"), staged("b", { position: 1, status: "queued" })];
    expect(
      uploadReducer(start, { type: "clear" }).map((item) => item.id),
    ).toEqual(["b"]);
  });
});
