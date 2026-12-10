import {
  PointerActivationConstraints,
  KeyboardSensor,
  PointerSensor,
} from "@dnd-kit/dom";
import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { useRef, useState, type ChangeEvent, type ComponentProps } from "react";
import type { Project, ProjectFile } from "../api/types";
import { isPlaceable } from "../uploads/assignment";
import { fileIdFromDragId, positionFromDropId } from "../uploads/dropIds";
import { isBusy } from "../uploads/staged";
import { UploadPanel } from "../uploads/UploadPanel";
import { useUploadQueue } from "../uploads/useUploadQueue";
import { ACCEPT_ATTRIBUTE } from "../uploads/validation";
import { DeleteImageDialog } from "./DeleteImageDialog";
import {
  describeActionError,
  useMoveFiles,
  useReplaceFile,
} from "./fileMutations";
import { planMove } from "./fileOps";
import type { FileActions } from "./ImageActions";
import { SlotGrid } from "./SlotGrid";

type ProviderProps = ComponentProps<typeof DragDropProvider>;
type DragStartHandler = NonNullable<ProviderProps["onDragStart"]>;
type DragEndHandler = NonNullable<ProviderProps["onDragEnd"]>;

// Mouse and pen: a small move starts a drag, so plain clicks still click.
// Touch: press and hold first, so scrolling the page still works.
// No keyboard sensor: keyboard users select an image and then activate a slot,
// or use the viewer's "Move to slot".
const sensors: ProviderProps["sensors"] = (defaults) => [
  ...defaults.filter(
    (sensor) => sensor !== PointerSensor && sensor !== KeyboardSensor,
  ),
  PointerSensor.configure({
    activationConstraints(event) {
      if (event.pointerType === "touch") {
        return [
          new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 }),
        ];
      }
      return [new PointerActivationConstraints.Distance({ value: 5 })];
    },
    // By default dnd-kit won't start a drag from any <button>, but our whole
    // thumbnail is one. Only elements marked data-no-drag (the remove "×")
    // should block a drag.
    preventActivation: (event) =>
      event.target instanceof Element &&
      event.target.closest("[data-no-drag]") !== null,
  }),
];

interface Notice {
  kind: "error" | "info";
  text: string;
}

export function ProjectImages({ project }: { project: Project }) {
  const queue = useUploadQueue(project);
  const moveFiles = useMoveFiles(project.url);
  const replaceFile = useReplaceFile(project.url);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  // The slot whose "choose a file" dialog is open.
  const [pickTarget, setPickTarget] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectFile | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const slotInputRef = useRef<HTMLInputElement>(null);
  const suppressOpenUntil = useRef(0);

  // Only a selection that still exists and isn't uploading counts.
  const selected =
    queue.items.find((item) => item.id === selectedId && !isBusy(item)) ?? null;

  // What follows the cursor while dragging: a tray image or an uploaded one.
  const activeStaged = queue.items.find((item) => item.id === activeId) ?? null;
  const activeFileId = activeId === null ? null : fileIdFromDragId(activeId);
  const activeFile =
    activeFileId === null
      ? null
      : (project.files.find((file) => file.id === activeFileId) ?? null);
  const overlaySrc = activeStaged?.previewUrl ?? activeFile?.url ?? null;

  function handleSelect(id: string) {
    setSelectedId((current) => (current === id ? null : id));
  }

  // Empty slot (or the Preview tile) clicked.
  function handlePlace(position: number) {
    if (selected) {
      queue.assign(selected.id, position);
      setSelectedId(null);
      return;
    }
    setPickTarget(position);
    slotInputRef.current?.click(); // nothing selected: choose a file for this slot
  }

  function handleSlotFile(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const [file] = files;
    if (file && pickTarget !== null) queue.addFiles([file], pickTarget);
  }

  /** From the viewer: errors are shown there. */
  async function moveFile(file: ProjectFile, position: number): Promise<void> {
    const plan = planMove(project.files, file.id, position);
    if (!plan) return;
    await moveFiles.mutateAsync(plan.changes);
  }

  /** From a drag: there is no dialog to show errors in, so use the banner. */
  function dragMoveFile(fileId: number, position: number) {
    const plan = planMove(project.files, fileId, position);
    if (!plan) return;
    const swapping = plan.kind === "swap";
    moveFiles.mutateAsync(plan.changes).catch((error: unknown) => {
      setNotice({
        kind: "error",
        text: `${swapping ? "Couldn't swap the images" : "Couldn't move the image"}: ${describeActionError(error)}${
          swapping
            ? " If a slot now shows two images, open one and move it where it belongs."
            : ""
        }`,
      });
    });
  }

  const fileActions: FileActions = {
    onMove: moveFile,
    onReplace: (file, replacement) =>
      replaceFile.mutateAsync({ old: file, replacement }),
    onRequestDelete: setDeleteTarget,
  };

  const handleDragStart: DragStartHandler = (event) => {
    const id = event.operation.source?.id;
    setActiveId(id === undefined ? null : String(id));
  };

  const handleDragEnd: DragEndHandler = (event) => {
    setActiveId(null);
    // A drag can end with a click event on the tile; don't let that open the viewer.
    suppressOpenUntil.current = Date.now() + 300;
    if (event.canceled) return;

    const sourceId = event.operation.source?.id;
    const targetId = event.operation.target?.id;
    if (sourceId === undefined || targetId === undefined) return;
    const position = positionFromDropId(String(targetId));
    if (position === null) return;

    // An image that is already uploaded: move it or swap it.
    const fileId = fileIdFromDragId(String(sourceId));
    if (fileId !== null) {
      dragMoveFile(fileId, position);
      return;
    }

    // An image from the tray: only into a free slot.
    if (!isPlaceable(position, project.files)) {
      setNotice({
        kind: "info",
        text: `Slot ${position} already has an image. Open that image and choose Replace to swap the file.`,
      });
      return;
    }
    queue.assign(String(sourceId), position);
    setSelectedId(null);
  };

  return (
    <>
      <DragDropProvider
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <UploadPanel
          queue={queue}
          selectedId={selected?.id ?? null}
          onSelect={handleSelect}
        />

        {notice && (
          <div
            role={notice.kind === "error" ? "alert" : "status"}
            className={`mt-4 flex items-start justify-between gap-3 rounded-md border px-3 py-2 text-sm ${
              notice.kind === "error"
                ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                : "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200"
            }`}
          >
            <p>{notice.text}</p>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="shrink-0 text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <SlotGrid
          files={project.files}
          staged={queue.items}
          armed={selected !== null}
          onPlace={handlePlace}
          onUnassign={queue.unassign}
          actions={fileActions}
          shouldIgnoreOpen={() => Date.now() < suppressOpenUntil.current}
        />
        <DragOverlay>
          {overlaySrc ? (
            <img
              src={overlaySrc}
              alt=""
              className="size-20 rounded-md object-cover shadow-lg"
            />
          ) : null}
        </DragOverlay>
      </DragDropProvider>

      <DeleteImageDialog
        file={deleteTarget}
        projectUrl={project.url}
        onClose={() => setDeleteTarget(null)}
      />

      {/* One hidden file picker, shared by all empty slots */}
      <input
        ref={slotInputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        aria-label="Choose an image for a slot"
        tabIndex={-1}
        className="hidden"
        onChange={handleSlotFile}
      />
    </>
  );
}
