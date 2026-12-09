import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { getApiErrorInfo } from "../api/errors";
import type { Project } from "../api/types";
import { BackLink } from "../components/BackLink";
import { Button } from "../components/Button";
import { ButtonLink } from "../components/ButtonLink";
import { DeleteProjectDialog } from "../projects/DeleteProjectDialog";
import {
  BlockSkeleton,
  LoadError,
  ProjectNotFound,
} from "../projects/PageStates";
import { useProject } from "../projects/queries";
import { formatDate, imageCountLabel } from "../projects/utils";

export default function ProjectDetailPage() {
  const { url = "" } = useParams();
  const navigate = useNavigate();
  const { data: project, error, isPending, refetch } = useProject(url);
  const [toDelete, setToDelete] = useState<Project | null>(null);

  if (isPending) return <BlockSkeleton />;
  if (!project) {
    const info = getApiErrorInfo(error);
    return info.status === 404 ? (
      <ProjectNotFound />
    ) : (
      <LoadError message={info.message} onRetry={() => void refetch()} />
    );
  }

  return (
    <>
      <BackLink to="/projects">Projects</BackLink>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {project.name}
          </h1>
          <p className="mt-1 font-mono text-sm text-neutral-500 dark:text-neutral-400">
            {project.url}
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink to={`/projects/${project.url}/edit`} variant="secondary">
            Edit
          </ButtonLink>
          <Button variant="secondary" onClick={() => setToDelete(project)}>
            Delete
          </Button>
        </div>
      </div>

      {project.description && (
        <p className="mt-4 max-w-2xl text-sm whitespace-pre-line">
          {project.description}
        </p>
      )}

      <p className="mt-6 text-sm text-neutral-500 dark:text-neutral-400">
        {imageCountLabel(project.files.length)} · Updated{" "}
        {formatDate(project.updated_at)}
      </p>
      <p className="mt-6 rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
        The image slots arrive in the next stage.
      </p>

      <DeleteProjectDialog
        project={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={() => void navigate("/projects", { replace: true })}
      />
    </>
  );
}
