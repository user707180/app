import {
  PointerActivationConstraints,
  KeyboardSensor,
  PointerSensor,
} from "@dnd-kit/dom";
import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { useRef, useState, type ChangeEvent, type ComponentProps } from "react";
import type { Project } from "../api/types";
import { positionFromDropId } from "../uploads/dropIds";
import { isBusy } from "../uploads/staged";
import { UploadPanel } from "../uploads/UploadPanel";
import { useUploadQueue } from "../uploads/useUploadQueue";
import { ACCEPT_ATTRIBUTE } from "../uploads/validation";
import { SlotGrid } from "./SlotGrid";

type ProviderProps = ComponentProps<typeof DragDropProvider>;
type DragStartHandler = NonNullable<ProviderProps["onDragStart"]>;
type DragEndHandler = NonNullable<ProviderProps["onDragEnd"]>;

// Mouse and pen: a small move starts a drag, so plain clicks still click.
// Touch: press and hold first, so scrolling the page still works.
// No keyboard sensor: keyboard users select an image and then activate a slot.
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

export function ProjectImages({ project }: { project: Project }) {
  const queue = useUploadQueue(project);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  // The slot whose "choose a file" dialog is open.
  const [pickTarget, setPickTarget] = useState<number | null>(null);
  const slotInputRef = useRef<HTMLInputElement>(null);

  // Only a selection that still exists and isn't uploading counts.
  const selected =
    queue.items.find((item) => item.id === selectedId && !isBusy(item)) ?? null;
  const activeItem = queue.items.find((item) => item.id === activeId) ?? null;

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

  const handleDragStart: DragStartHandler = (event) => {
    console.log("drag started", event.operation.source?.id);
    const id = event.operation.source?.id;
    setActiveId(id === undefined ? null : String(id));
  };

  const handleDragEnd: DragEndHandler = (event) => {
    setActiveId(null);
    if (event.canceled) return;
    const sourceId = event.operation.source?.id;
    const targetId = event.operation.target?.id;
    if (sourceId === undefined || targetId === undefined) return;
    const position = positionFromDropId(String(targetId));
    if (position === null) return;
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
        <SlotGrid
          files={project.files}
          staged={queue.items}
          armed={selected !== null}
          onPlace={handlePlace}
          onUnassign={queue.unassign}
        />
        <DragOverlay>
          {activeItem ? (
            <img
              src={activeItem.previewUrl}
              alt=""
              className="size-20 rounded-md object-cover shadow-lg"
            />
          ) : null}
        </DragOverlay>
      </DragDropProvider>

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
