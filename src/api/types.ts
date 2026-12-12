export type Role = "admin" | "user";

export interface User {
  id: number;
  name: string;
  /** Lowercase, 3 to 30 characters: letters, digits, underscore. */
  username: string;
  role: Role;
}

export interface ProjectFile {
  id: number;
  /** Absolute URL, usable directly in <img src>. */
  url: string;
  original_name: string;
  mime_type: string;
  size: number;
  /** 0 = no specific position (e.g. a preview image). */
  position: number;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  /** Slug used in URLs: letters and digits only. */
  url: string;
  created_at: string;
  updated_at: string;
  /** Sorted by position, then id. */
  files: ProjectFile[];
}

/** Single-object responses: { data: ... } */
export interface DataResponse<T> {
  data: T;
}

/** Laravel pagination. */
export interface PaginatedResponse<T> {
  data: T[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    [key: string]: unknown; // Laravel adds more fields we don't use
  };
}

/** /login and /register return the user AND the token (no `data` wrapper). */
export interface AuthResponse {
  user: User;
  token: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  username: string;
  password: string;
  password_confirmation: string;
}

/** What the create and edit forms send (PATCH takes any subset). */
export interface ProjectInput {
  name: string;
  description: string | null;
  /** The slug. */
  url: string;
}
