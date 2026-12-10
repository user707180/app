import { apiClient } from "./client";
import type {
  DataResponse,
  PaginatedResponse,
  Project,
  ProjectInput,
  ProjectFile,
} from "./types";

// Slugs are letters and digits only, but encode anyway: never trust a URL segment.
const path = (url: string) => `/projects/${encodeURIComponent(url)}`;

export async function listProjects(
  page: number,
): Promise<PaginatedResponse<Project>> {
  const { data } = await apiClient().get<PaginatedResponse<Project>>(
    "/projects",
    {
      params: { page },
    },
  );
  return data;
}

export async function getProject(url: string): Promise<Project> {
  const { data } = await apiClient().get<DataResponse<Project>>(path(url));
  return data.data;
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const { data } = await apiClient().post<DataResponse<Project>>(
    "/projects",
    input,
  );
  return data.data;
}

export async function updateProject(
  url: string,
  changes: Partial<ProjectInput>,
): Promise<Project> {
  const { data } = await apiClient().patch<DataResponse<Project>>(
    path(url),
    changes,
  );
  return data.data;
}

export async function deleteProject(url: string): Promise<void> {
  await apiClient().delete(path(url));
}

export interface UploadOptions {
  signal?: AbortSignal;
  /** 0 to 100, as the browser sends the file. */
  onProgress?: (percent: number) => void;
}

/** One file per request, as the API requires. */
export async function uploadProjectFile(
  url: string,
  file: File,
  position: number,
  options: UploadOptions = {},
): Promise<ProjectFile> {
  const form = new FormData();
  form.append("file", file);
  form.append("position", String(position));

  // No Content-Type header: the browser adds the multipart boundary itself.
  const { data } = await apiClient().post<DataResponse<ProjectFile>>(
    `${path(url)}/files`,
    form,
    {
      signal: options.signal,
      onUploadProgress: (event) => {
        if (event.progress !== undefined)
          options.onProgress?.(Math.round(event.progress * 100));
      },
    },
  );
  return data.data;
}

/** Moves one file to another position (0 = preview). */
export async function moveProjectFile(
  url: string,
  fileId: number,
  position: number,
): Promise<ProjectFile> {
  const { data } = await apiClient().patch<DataResponse<ProjectFile>>(
    `${path(url)}/files/${fileId}`,
    { position }, // the key must be present, even for 0
  );
  return data.data;
}

export async function deleteProjectFile(
  url: string,
  fileId: number,
): Promise<void> {
  await apiClient().delete(`${path(url)}/files/${fileId}`);
}
