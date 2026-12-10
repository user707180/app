import { useNavigate, useParams } from "react-router";
import { getApiErrorInfo } from "../api/errors";
import type { ProjectInput } from "../api/types";
import { BackLink } from "../components/BackLink";
import {
  BlockSkeleton,
  LoadError,
  ProjectNotFound,
} from "../projects/PageStates";
import { ProjectForm } from "../projects/ProjectForm";
import { useProject, useUpdateProject } from "../projects/queries";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function EditProjectPage() {
  const { url = "" } = useParams();
  const navigate = useNavigate();
  const { data: project, error, isPending, refetch } = useProject(url);
  const update = useUpdateProject();
  useDocumentTitle(project ? `Edit ${project.name}` : "Edit project");

  if (isPending) return <BlockSkeleton />;
  if (!project) {
    const info = getApiErrorInfo(error);
    return info.status === 404 ? (
      <ProjectNotFound />
    ) : (
      <LoadError message={info.message} onRetry={() => void refetch()} />
    );
  }

  const handleSubmit = async (values: ProjectInput) => {
    // PATCH takes any subset, so send ONLY what changed. (Re-sending an unchanged
    // slug could trip a "slug already taken" check against the project itself.)
    const changes: Partial<ProjectInput> = {};
    if (values.name !== project.name) changes.name = values.name;
    if (values.url !== project.url) changes.url = values.url;
    if (values.description !== project.description)
      changes.description = values.description;

    const saved = await update.mutateAsync({ url: project.url, changes });
    // If the slug changed, this lands on the NEW address, not a dead page.
    void navigate(`/projects/${saved.url}`, { replace: true });
  };

  return (
    <>
      <BackLink to={`/projects/${project.url}`}>{project.name}</BackLink>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Edit project
      </h1>
      <div className="mt-6 max-w-xl">
        <ProjectForm
          mode="edit"
          initial={{
            name: project.name,
            url: project.url,
            description: project.description,
          }}
          submitLabel="Save changes"
          cancelTo={`/projects/${project.url}`}
          onSubmit={handleSubmit}
        />
      </div>
    </>
  );
}
