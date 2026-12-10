import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getApiErrorInfo } from "../api/errors";
import {
  deleteProjectFile,
  moveProjectFile,
  uploadProjectFile,
} from "../api/projects";
import type { Project, ProjectFile } from "../api/types";
import { applyPositionChanges, type PositionChange } from "./fileOps";
import {
  addFileToProjectCache,
  projectKeys,
  removeFileFromProjectCache,
} from "./queries";

/** The new image is safely uploaded, but the old one couldn't be deleted. */
export class PartialReplaceError extends Error {
  constructor() {
    super(
      "The new image was uploaded, but the old one could not be removed, so this slot holds two images. Delete the old one by hand.",
    );
    this.name = "PartialReplaceError";
  }
}

/** A message that is safe to show, preferring the API's own field messages. */
export function describeActionError(error: unknown): string {
  if (error instanceof PartialReplaceError) return error.message;
  const info = getApiErrorInfo(error);
  return (
    info.fieldErrors.file?.[0] ?? info.fieldErrors.position?.[0] ?? info.message
  );
}

function useRefreshProject(projectUrl: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({
      queryKey: projectKeys.detail(projectUrl),
    });
    void queryClient.invalidateQueries({ queryKey: projectKeys.lists });
  };
}

/**
 * Moves (one change) or swaps (two changes) images. The grid updates at once;
 * if the server refuses, it snaps back. Afterwards it always re-reads the
 * server's version, which also repairs a swap that only half-finished.
 */
export function useMoveFiles(projectUrl: string) {
  const queryClient = useQueryClient();
  const refresh = useRefreshProject(projectUrl);

  return useMutation({
    mutationFn: async (changes: PositionChange[]) => {
      // One at a time. In between, a swap briefly shows two images in a slot,
      // which the API allows.
      for (const change of changes) {
        await moveProjectFile(projectUrl, change.id, change.position);
      }
    },
    onMutate: async (changes) => {
      const key = projectKeys.detail(projectUrl);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Project>(key);
      if (previous) {
        queryClient.setQueryData<Project>(key, {
          ...previous,
          files: applyPositionChanges(previous.files, changes),
        });
      }
      return { previous };
    },
    onError: (_error, _changes, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          projectKeys.detail(projectUrl),
          context.previous,
        );
      }
    },
    onSettled: refresh,
  });
}

/** Replace = upload the new image into the same slot, THEN delete the old one. */
export function useReplaceFile(projectUrl: string) {
  const queryClient = useQueryClient();
  const refresh = useRefreshProject(projectUrl);

  return useMutation({
    mutationFn: async ({
      old,
      replacement,
    }: {
      old: ProjectFile;
      replacement: File;
    }): Promise<ProjectFile> => {
      // Upload first: if this fails, nothing has changed.
      const saved = await uploadProjectFile(
        projectUrl,
        replacement,
        old.position,
      );
      addFileToProjectCache(queryClient, projectUrl, saved);
      try {
        await deleteProjectFile(projectUrl, old.id);
      } catch {
        throw new PartialReplaceError(); // the slot honestly shows both images
      }
      removeFileFromProjectCache(queryClient, projectUrl, old.id);
      return saved;
    },
    onSettled: refresh,
  });
}

export function useDeleteFile(projectUrl: string) {
  const queryClient = useQueryClient();
  const refresh = useRefreshProject(projectUrl);

  return useMutation({
    mutationFn: (fileId: number) => deleteProjectFile(projectUrl, fileId),
    onSuccess: (_result, fileId) =>
      removeFileFromProjectCache(queryClient, projectUrl, fileId),
    onSettled: refresh,
  });
}
