import { useRef, useState } from "react";
import type { ProjectFile } from "../api/types";
import { Button } from "../components/Button";
import { FormAlert } from "../components/FormAlert";
import { inputClasses } from "../components/fieldStyles";
import { ACCEPT_ATTRIBUTE, validateFile } from "../uploads/validation";
import { describeActionError } from "./fileMutations";
import { planMove } from "./fileOps";
import { MAX_SLOT_POSITION } from "./slots";

export interface FileActions {
  onMove: (file: ProjectFile, position: number) => Promise<void>;
  /** Resolves with the new image. */
  onReplace: (file: ProjectFile, replacement: File) => Promise<ProjectFile>;
  onRequestDelete: (file: ProjectFile) => void;
}

interface ImageActionsProps {
  file: ProjectFile;
  allFiles: readonly ProjectFile[];
  actions: FileActions;
}

export function ImageActions({ file, allFiles, actions }: ImageActionsProps) {
  const [slotText, setSlotText] = useState("");
  const [pending, setPending] = useState<"move" | "replace" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const target = slotText.trim() === "" ? null : Number(slotText);
  const plan =
    target !== null && target >= 1 ? planMove(allFiles, file.id, target) : null;
  const idle = pending === null;

  let hint: string | null = null;
  if (target !== null && plan === null) {
    hint =
      target === file.position
        ? "It's already in that slot."
        : `Enter a slot number from 1 to ${MAX_SLOT_POSITION}.`;
  } else if (plan?.kind === "swap") {
    hint = `Slot ${target} already has an image. The two will swap places.`;
  }

  async function run(kind: "move" | "replace", action: () => Promise<unknown>) {
    setPending(kind);
    setError(null);
    try {
      await action();
      setSlotText("");
    } catch (caught) {
      setError(describeActionError(caught));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
      {error && <FormAlert message={error} />}

      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (target !== null && plan)
              void run("move", () => actions.onMove(file, target));
          }}
        >
          <label className="text-xs font-medium">
            <span className="mb-1 block">Move to slot</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_SLOT_POSITION}
              value={slotText}
              onChange={(event) => setSlotText(event.target.value)}
              className={`${inputClasses} w-24`}
            />
          </label>
          <Button
            type="submit"
            variant="secondary"
            isLoading={pending === "move"}
            disabled={!plan || !idle}
          >
            Move
          </Button>
        </form>

        <Button
          variant="secondary"
          disabled={file.position === 0 || !idle}
          onClick={() => void run("move", () => actions.onMove(file, 0))}
        >
          Make preview
        </Button>

        <div className="ml-auto flex gap-2">
          <Button
            variant="secondary"
            isLoading={pending === "replace"}
            disabled={!idle}
            onClick={() => replaceInputRef.current?.click()}
          >
            Replace…
          </Button>
          <Button
            variant="secondary"
            className="text-red-600 dark:text-red-400"
            disabled={!idle}
            onClick={() => actions.onRequestDelete(file)}
          >
            Delete
          </Button>
        </div>
      </div>

      {hint && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{hint}</p>
      )}

      <input
        ref={replaceInputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        aria-label="Choose a replacement image"
        tabIndex={-1}
        className="hidden"
        onChange={(event) => {
          const [replacement] = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (!replacement) return;
          const problem = validateFile(replacement);
          if (problem) {
            setError(`${replacement.name}: ${problem}`);
            return;
          }
          void run("replace", () => actions.onReplace(file, replacement));
        }}
      />
    </div>
  );
}
