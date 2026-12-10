import { useNavigate } from "react-router";
import { BackLink } from "../components/BackLink";
import { ProjectForm } from "../projects/ProjectForm";
import { useCreateProject } from "../projects/queries";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function NewProjectPage() {
  useDocumentTitle("New project");
  const navigate = useNavigate();
  const create = useCreateProject();

  return (
    <>
      <BackLink to="/projects">Projects</BackLink>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        New project
      </h1>
      <div className="mt-6 max-w-xl">
        <ProjectForm
          mode="create"
          submitLabel="Create project"
          cancelTo="/projects"
          onSubmit={async (values) => {
            const created = await create.mutateAsync(values);
            // replace: Back from the new project skips the finished form.
            void navigate(`/projects/${created.url}`, { replace: true });
          }}
        />
      </div>
    </>
  );
}
