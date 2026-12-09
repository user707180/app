import type { Project, ProjectFile, User } from "../api/types";
import { setToken } from "../auth/tokenStorage";
import type { FakeHandler } from "./fakeApi";

export const adminUser: User = {
  id: 1,
  name: "Ada Admin",
  email: "ada@example.com",
  role: "admin",
};

/** Signs the test in as an admin: stores a token and answers GET /me. */
export function adminSession(): Record<string, FakeHandler> {
  setToken("admin-token");
  return { "GET /me": () => ({ status: 200, data: { data: adminUser } }) };
}

export function makeFile(id: number, position = 0): ProjectFile {
  return {
    id,
    url: `https://api.test/storage/projects/1/${id}.jpg`,
    original_name: `photo${id}.jpg`,
    mime_type: "image/jpeg",
    size: 1000,
    position,
  };
}

export function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 1,
    name: "Alpha",
    description: null,
    url: "alpha",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-02T00:00:00Z",
    files: [],
    ...overrides,
  };
}

/** Wraps projects in Laravel's pagination envelope. */
export function paginated(items: Project[], page = 1, lastPage = 1) {
  return {
    data: items,
    links: { first: null, last: null, prev: null, next: null },
    meta: {
      current_page: page,
      last_page: lastPage,
      per_page: 15,
      total: items.length,
    },
  };
}
