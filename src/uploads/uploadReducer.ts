import { isBusy, type StagedFile } from "./staged";

export type UploadAction =
  | { type: "add"; items: StagedFile[] }
  | { type: "remove"; id: string }
  | { type: "assign"; id: string; position: number | null }
  | { type: "assignMany"; assignments: { id: string; position: number }[] }
  | { type: "queue"; ids: string[] }
  | { type: "begin"; id: string }
  | { type: "progress"; id: string; progress: number }
  | { type: "succeed"; id: string }
  | { type: "fail"; id: string; message: string }
  | { type: "reset"; ids: string[] }
  | { type: "clear" };

function update(
  state: StagedFile[],
  id: string,
  patch: Partial<StagedFile>,
): StagedFile[] {
  return state.map((item) => (item.id === id ? { ...item, ...patch } : item));
}

function assignOne(
  state: StagedFile[],
  id: string,
  position: number | null,
): StagedFile[] {
  const target = state.find((item) => item.id === id);
  if (!target || isBusy(target)) return state;
  // One image per numbered slot. (Preview, position 0, may hold several.)
  const taken =
    position !== null &&
    position > 0 &&
    state.some((item) => item.id !== id && item.position === position);
  if (taken) return state;
  // Moving an image gives it a clean slate (clears an old error).
  return update(state, id, {
    position,
    status: "staged",
    progress: 0,
    error: null,
  });
}

export function uploadReducer(
  state: StagedFile[],
  action: UploadAction,
): StagedFile[] {
  switch (action.type) {
    case "add":
      return [...state, ...action.items];
    case "remove":
      return state.filter((item) => item.id !== action.id || isBusy(item));
    case "assign":
      return assignOne(state, action.id, action.position);
    case "assignMany":
      return action.assignments.reduce(
        (current, entry) => assignOne(current, entry.id, entry.position),
        state,
      );
    case "queue":
      return state.map((item) =>
        action.ids.includes(item.id) && item.position !== null && !isBusy(item)
          ? { ...item, status: "queued" as const, progress: 0, error: null }
          : item,
      );
    case "begin":
      return update(state, action.id, { status: "uploading", progress: 0 });
    case "progress":
      return update(state, action.id, { progress: action.progress });
    case "succeed":
      return state.filter((item) => item.id !== action.id);
    case "fail":
      return update(state, action.id, {
        status: "error",
        progress: 0,
        error: action.message,
      });
    case "reset":
      return state.map((item) =>
        action.ids.includes(item.id) && isBusy(item)
          ? { ...item, status: "staged" as const, progress: 0 }
          : item,
      );
    case "clear":
      return state.filter(isBusy);
  }
}
