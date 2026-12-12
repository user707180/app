import { useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { getApiErrorInfo } from "../api/errors";
import { useAuth } from "../auth/useAuth";
import { Pagination } from "../components/Pagination";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { LoadError } from "../projects/PageStates";
import { parsePage } from "../projects/utils";
import { useUsersPage } from "../users/queries";
import { RoleChangeDialog, type RoleChange } from "../users/RoleChangeDialog";
import { isRole, roleLabel } from "../users/roles";

export default function UsersPage() {
  useDocumentTitle("Users");
  const { user: me } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get("page"));
  const { data, error, isPending, isError, isPlaceholderData, refetch } =
    useUsersPage(page);
  const [change, setChange] = useState<RoleChange | null>(null);

  // Past the last page: step back.
  if (data && !isPlaceholderData && page > data.meta.last_page) {
    const last = data.meta.last_page;
    return (
      <Navigate to={last > 1 ? `/users?page=${last}` : "/users"} replace />
    );
  }

  // The page lives in the URL, so refresh and the Back button keep working.
  function goToPage(next: number) {
    setSearchParams(next <= 1 ? {} : { page: String(next) });
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
        Choose who can manage projects. A role change takes effect immediately.
      </p>

      <div className="mt-6">
        {isPending && <ListSkeleton />}

        {isError && !data && (
          <LoadError
            message={getApiErrorInfo(error).message}
            onRetry={() => void refetch()}
          />
        )}

        {data && (
          <>
            <div
              className={`overflow-x-auto rounded-lg border border-neutral-200 transition-opacity dark:border-neutral-800 ${
                isPlaceholderData ? "opacity-60" : ""
              }`}
            >
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs text-neutral-500 uppercase dark:border-neutral-800 dark:text-neutral-400">
                  <tr>
                    <th className="px-4 py-2 font-medium">Username</th>
                    <th className="hidden px-4 py-2 font-medium sm:table-cell">
                      Name
                    </th>
                    <th className="px-4 py-2 font-medium">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {data.data.map((user) => {
                    const isMe = user.id === me?.id;
                    return (
                      <tr key={user.id}>
                        <td className="px-4 py-3 font-mono">
                          {user.username}
                          {isMe && (
                            <span className="ml-2 font-sans text-xs text-neutral-500 dark:text-neutral-400">
                              (you)
                            </span>
                          )}
                        </td>
                        <td className="hidden px-4 py-3 sm:table-cell">
                          {user.name}
                        </td>
                        <td className="px-4 py-3">
                          {isMe ? (
                            // The API refuses self-changes, so don't offer one.
                            <span className="text-neutral-500 dark:text-neutral-400">
                              {roleLabel(user.role)}{" "}
                              <span className="text-xs">
                                · you can't change your own role
                              </span>
                            </span>
                          ) : (
                            <select
                              aria-label={`Role for ${user.username}`}
                              value={user.role}
                              onChange={(event) => {
                                const next = event.target.value;
                                // Controlled: the select keeps showing the current role
                                // until the change is confirmed AND saved.
                                if (isRole(next) && next !== user.role)
                                  setChange({ user, role: next });
                              }}
                              className="rounded-md border border-neutral-200 bg-transparent px-2 py-1 text-sm dark:border-neutral-800"
                            >
                              <option value="user">User</option>
                              <option value="admin">Admin</option>
                            </select>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              lastPage={data.meta.last_page}
              total={data.meta.total}
              itemLabel="users"
              onPageChange={goToPage}
            />
          </>
        )}
      </div>

      <RoleChangeDialog change={change} onClose={() => setChange(null)} />
    </>
  );
}

function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading users" className="space-y-2">
      {[0, 1, 2, 3, 4].map((row) => (
        <div
          key={row}
          className="h-12 animate-pulse rounded-md bg-neutral-200 dark:bg-neutral-800"
        />
      ))}
    </div>
  );
}
