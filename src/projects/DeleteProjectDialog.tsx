import { useState } from "react";
import { getApiErrorInfo } from "../api/errors";
import type { Project } from "../api/types";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useDeleteProject } from "./queries";
import { imageCountLabel } from "./utils";

interface DeleteProjectDialogProps {
  /** null = closed. */
  project: Project | null;
  onClose: () => void;
  /** Runs after a successful delete (the detail page uses it to leave). */
  onDeleted?: () => void;
}

export function DeleteProjectDialog({
  project,
  onClose,
  onDeleted,
}: DeleteProjectDialogProps) {
  if (!project) return null;
  // key: a fresh error/loading state for every project the dialog opens for.
  return (
    <DialogBody
      key={project.id}
      project={project}
      onClose={onClose}
      onDeleted={onDeleted}
    />
  );
}

function DialogBody({
  project,
  onClose,
  onDeleted,
}: {
  project: Project;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const deleteProject = useDeleteProject();
  const [error, setError] = useState<string | null>(null);
  const imageCount = project.files.length;

  async function handleConfirm() {
    setError(null);
    try {
      await deleteProject.mutateAsync(project.url);
      onClose();
      onDeleted?.();
    } catch (caught) {
      setError(getApiErrorInfo(caught).message); // keep the dialog open to show why
    }
  }

  return (
    <ConfirmDialog
      title={`Delete "${project.name}"?`}
      description={`This permanently deletes the project${
        imageCount > 0 ? ` and its ${imageCountLabel(imageCount)}` : ""
      }. This can't be undone.`}
      confirmLabel="Delete project"
      isLoading={deleteProject.isPending}
      error={error}
      onConfirm={() => void handleConfirm()}
      onCancel={onClose}
    />
  );
}
