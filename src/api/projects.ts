import { apiClient } from "./client";
import type {
  DataResponse,
  PaginatedResponse,
  Project,
  ProjectInput,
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
