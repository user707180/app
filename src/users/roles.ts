import type { Role } from "../api/types";

export function isRole(value: unknown): value is Role {
  return value === "admin" || value === "user";
}

export function roleLabel(role: Role): string {
  return role === "admin" ? "Admin" : "User";
}
