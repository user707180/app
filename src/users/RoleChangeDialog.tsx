import { useState } from "react";
import { getApiErrorInfo } from "../api/errors";
import type { Role, User } from "../api/types";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useUpdateUserRole } from "./queries";

export interface RoleChange {
  user: User;
  role: Role;
}

/** `change` null = closed. */
export function RoleChangeDialog({
  change,
  onClose,
}: {
  change: RoleChange | null;
  onClose: () => void;
}) {
  if (!change) return null;
  // key: fresh error/loading state for every change the dialog opens for.
  return (
    <DialogBody
      key={`${change.user.id}-${change.role}`}
      change={change}
      onClose={onClose}
    />
  );
}

function DialogBody({
  change,
  onClose,
}: {
  change: RoleChange;
  onClose: () => void;
}) {
  const update = useUpdateUserRole();
  const [error, setError] = useState<string | null>(null);
  const promoting = change.role === "admin";

  async function handleConfirm() {
    setError(null);
    try {
      await update.mutateAsync({ id: change.user.id, role: change.role });
      onClose();
    } catch (caught) {
      const info = getApiErrorInfo(caught);
      setError(info.fieldErrors.role?.[0] ?? info.message); // keep the dialog open to show why
    }
  }

  return (
    <ConfirmDialog
      title={
        promoting
          ? `Make ${change.user.username} an admin?`
          : `Remove admin rights from ${change.user.username}?`
      }
      description={
        promoting
          ? "Admins can create, edit and delete projects and images, and change other users' roles. This takes effect immediately."
          : "They will lose access to the admin area immediately."
      }
      confirmLabel={promoting ? "Make admin" : "Remove admin rights"}
      isLoading={update.isPending}
      error={error}
      onConfirm={() => void handleConfirm()}
      onCancel={onClose}
    />
  );
}
