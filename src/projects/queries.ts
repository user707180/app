import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from "../api/projects";
import type { Project, ProjectInput, ProjectFile } from "../api/types";
import type { QueryClient } from "@tanstack/react-query";

/** One place for cache keys, so invalidation can't drift out of sync. */
export const projectKeys = {
  lists: ["projects", "list"] as const,
  list: (page: number) => ["projects", "list", page] as const,
  detail: (url: string) => ["projects", "detail", url] as const,
};

export function useProjectsPage(page: number) {
  return useQuery({
    queryKey: projectKeys.list(page),
    queryFn: () => listProjects(page),
    // Keep showing the old page while the next one loads: no flicker.
    placeholderData: keepPreviousData,
  });
}

export function useProject(url: string) {
  return useQuery({
    queryKey: projectKeys.detail(url),
    queryFn: () => getProject(url),
    enabled: url !== "",
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProjectInput) => createProject(input),
    onSuccess: (project: Project) => {
      // The detail page can show the new project instantly.
      queryClient.setQueryData(projectKeys.detail(project.url), project);
      void queryClient.invalidateQueries({ queryKey: projectKeys.lists });
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      url,
      changes,
    }: {
      url: string;
      changes: Partial<ProjectInput>;
    }) => updateProject(url, changes),
    onSuccess: (project, { url }) => {
      if (project.url !== url) {
        // The slug changed: the old address is dead. Mark it stale WITHOUT
        // refetching, because the page showing it is about to navigate away.
        void queryClient.invalidateQueries({
          queryKey: projectKeys.detail(url),
          refetchType: "none",
        });
      }
      queryClient.setQueryData(projectKeys.detail(project.url), project);
      void queryClient.invalidateQueries({ queryKey: projectKeys.lists });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (url: string) => deleteProject(url),
    onSuccess: (_result, url) => {
      // Same reasoning: stale, but no refetch while its page is still mounted.
      void queryClient.invalidateQueries({
        queryKey: projectKeys.detail(url),
        refetchType: "none",
      });
      void queryClient.invalidateQueries({ queryKey: projectKeys.lists });
    },
  });
}

/** The API's order: position, then id. */
export function sortFiles(files: readonly ProjectFile[]): ProjectFile[] {
  return [...files].sort((a, b) => a.position - b.position || a.id - b.id);
}

/**
 * Puts a just-uploaded file straight into the cached project, so it appears
 * in its slot at once instead of after the next refetch.
 */
export function addFileToProjectCache(
  queryClient: QueryClient,
  projectUrl: string,
  file: ProjectFile,
): void {
  queryClient.setQueryData<Project>(projectKeys.detail(projectUrl), (old) => {
    if (!old || old.files.some((existing) => existing.id === file.id))
      return old;
    return { ...old, files: sortFiles([...old.files, file]) };
  });
}

export function removeFileFromProjectCache(
  queryClient: QueryClient,
  projectUrl: string,
  fileId: number,
): void {
  queryClient.setQueryData<Project>(projectKeys.detail(projectUrl), (old) =>
    old
      ? { ...old, files: old.files.filter((file) => file.id !== fileId) }
      : old,
  );
}
