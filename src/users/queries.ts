import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { getApiErrorInfo } from "../api/errors";
import { listUsers, updateUserRole } from "../api/users";
import type { PaginatedResponse, Role, User } from "../api/types";

export const userKeys = {
  lists: ["users", "list"] as const,
  list: (page: number) => ["users", "list", page] as const,
};

export function useUsersPage(page: number) {
  return useQuery({
    queryKey: userKeys.list(page),
    queryFn: () => listUsers(page),
    // Keep showing the old page while the next one loads: no flicker.
    placeholderData: keepPreviousData,
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: number; role: Role }) =>
      updateUserRole(id, role),
    onSuccess: (updated) => {
      // Put the server's version of the user into every cached page.
      queryClient.setQueriesData<PaginatedResponse<User>>(
        { queryKey: userKeys.lists },
        (old) =>
          old && {
            ...old,
            data: old.data.map((user) =>
              user.id === updated.id ? updated : user,
            ),
          },
      );
    },
    onError: (error) => {
      // The user no longer exists: re-read the list so it disappears.
      if (getApiErrorInfo(error).status === 404) {
        void queryClient.invalidateQueries({ queryKey: userKeys.lists });
      }
    },
  });
}
