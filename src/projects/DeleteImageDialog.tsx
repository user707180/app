import { useState } from "react";
import type { ProjectFile } from "../api/types";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { describeActionError, useDeleteFile } from "./fileMutations";

interface DeleteImageDialogProps {
  /** null = closed. */
  file: ProjectFile | null;
  projectUrl: string;
  onClose: () => void;
}

export function DeleteImageDialog({
  file,
  projectUrl,
  onClose,
}: DeleteImageDialogProps) {
  if (!file) return null;
  // key: fresh error/loading state for every image the dialog opens for.
  return (
    <DialogBody
      key={file.id}
      file={file}
      projectUrl={projectUrl}
      onClose={onClose}
    />
  );
}

function DialogBody({
  file,
  projectUrl,
  onClose,
}: {
  file: ProjectFile;
  projectUrl: string;
  onClose: () => void;
}) {
  const deleteFile = useDeleteFile(projectUrl);
  const [error, setError] = useState<string | null>(null);
  const where =
    file.position === 0 ? "the preview area" : `slot ${file.position}`;

  async function handleConfirm() {
    setError(null);
    try {
      await deleteFile.mutateAsync(file.id);
      onClose(); // the viewer closes by itself: its image no longer exists
    } catch (caught) {
      setError(describeActionError(caught)); // keep the dialog open to show why
    }
  }

  return (
    <ConfirmDialog
      title={`Delete ${file.original_name}?`}
      description={`This permanently deletes the image from ${where}. This can't be undone.`}
      confirmLabel="Delete image"
      isLoading={deleteFile.isPending}
      error={error}
      onConfirm={() => void handleConfirm()}
      onCancel={onClose}
    />
  );
}
