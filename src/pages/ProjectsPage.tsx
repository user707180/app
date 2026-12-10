import { useState } from "react";
import { Navigate, Link, useNavigate, useSearchParams } from "react-router";
import { getApiErrorInfo } from "../api/errors";
import type { Project } from "../api/types";
import { ButtonLink } from "../components/ButtonLink";
import { PencilIcon, TrashIcon } from "../components/icons";
import { Pagination } from "../components/Pagination";
import { DeleteProjectDialog } from "../projects/DeleteProjectDialog";
import { LoadError } from "../projects/PageStates";
import { useProjectsPage } from "../projects/queries";
import { formatDate, parsePage } from "../projects/utils";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const iconButton =
  "inline-flex size-8 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-200 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white dark:focus-visible:outline-white";

export default function ProjectsPage() {
  useDocumentTitle("Projects");
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get("page"));
  const { data, error, isPending, isError, isPlaceholderData, refetch } =
    useProjectsPage(page);
  const [toDelete, setToDelete] = useState<Project | null>(null);

  // Past the last page (e.g. after deleting the only row on it): step back.
  if (data && !isPlaceholderData && page > data.meta.last_page) {
    const last = data.meta.last_page;
    return (
      <Navigate
        to={last > 1 ? `/projects?page=${last}` : "/projects"}
        replace
      />
    );
  }

  // The page lives in the URL, so refresh and the Back button keep working.
  function goToPage(next: number) {
    setSearchParams(next <= 1 ? {} : { page: String(next) });
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <ButtonLink to="/projects/new">New project</ButtonLink>
      </div>

      <div className="mt-6">
        {isPending && <ListSkeleton />}

        {isError && !data && (
          <LoadError
            message={getApiErrorInfo(error).message}
            onRetry={() => void refetch()}
          />
        )}

        {data && data.data.length === 0 && (
          <div className="rounded-lg border border-dashed border-neutral-300 p-10 text-center dark:border-neutral-700">
            <p className="font-medium">No projects yet</p>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Projects hold the images for your showcase site.
            </p>
            <ButtonLink to="/projects/new" className="mt-4">
              Create the first project
            </ButtonLink>
          </div>
        )}

        {data && data.data.length > 0 && (
          <>
            <div
              className={`overflow-x-auto rounded-lg border border-neutral-200 transition-opacity dark:border-neutral-800 ${
                isPlaceholderData ? "opacity-60" : ""
              }`}
            >
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs text-neutral-500 uppercase dark:border-neutral-800 dark:text-neutral-400">
                  <tr>
                    <th className="px-4 py-2 font-medium">Name</th>
                    <th className="hidden px-4 py-2 font-medium sm:table-cell">
                      Slug
                    </th>
                    <th className="px-4 py-2 font-medium">Images</th>
                    <th className="hidden px-4 py-2 font-medium md:table-cell">
                      Updated
                    </th>
                    <th className="px-4 py-2">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {data.data.map((project) => (
                    <tr
                      key={project.id}
                      className="cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900"
                      onClick={(event) => {
                        // Clicks on the link or buttons do their own thing.
                        if ((event.target as HTMLElement).closest("a, button"))
                          return;
                        void navigate(`/projects/${project.url}`);
                      }}
                    >
                      <td className="px-4 py-3 font-medium">
                        <Link
                          to={`/projects/${project.url}`}
                          className="hover:underline"
                        >
                          {project.name}
                        </Link>
                      </td>
                      <td className="hidden px-4 py-3 font-mono text-neutral-500 sm:table-cell dark:text-neutral-400">
                        {project.url}
                      </td>
                      <td className="px-4 py-3">{project.files.length}</td>
                      <td className="hidden px-4 py-3 text-neutral-500 md:table-cell dark:text-neutral-400">
                        {formatDate(project.updated_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link
                            to={`/projects/${project.url}/edit`}
                            aria-label={`Edit ${project.name}`}
                            className={iconButton}
                          >
                            <PencilIcon />
                          </Link>
                          <button
                            type="button"
                            aria-label={`Delete ${project.name}`}
                            className={iconButton}
                            onClick={() => setToDelete(project)}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              lastPage={data.meta.last_page}
              total={data.meta.total}
              onPageChange={goToPage}
            />
          </>
        )}
      </div>

      <DeleteProjectDialog
        project={toDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}

function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading projects" className="space-y-2">
      {[0, 1, 2, 3, 4].map((row) => (
        <div
          key={row}
          className="h-12 animate-pulse rounded-md bg-neutral-200 dark:bg-neutral-800"
        />
      ))}
    </div>
  );
}
