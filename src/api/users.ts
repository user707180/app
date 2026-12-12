import { apiClient } from "./client";
import type { DataResponse, PaginatedResponse, Role, User } from "./types";

export async function listUsers(
  page: number,
): Promise<PaginatedResponse<User>> {
  const { data } = await apiClient().get<PaginatedResponse<User>>("/users", {
    params: { page },
  });
  return data;
}

export async function updateUserRole(id: number, role: Role): Promise<User> {
  const { data } = await apiClient().patch<DataResponse<User>>(
    `/users/${id}/role`,
    { role },
  );
  return data.data;
}
