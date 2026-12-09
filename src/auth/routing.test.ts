import { describe, expect, it } from "vitest";
import type { User } from "../api/types";
import {
  homePathFor,
  isSafeInternalPath,
  resolvePostLoginPath,
} from "./routing";

const admin: User = {
  id: 1,
  name: "Ada",
  email: "ada@example.com",
  role: "admin",
};
const member: User = {
  id: 2,
  name: "Jane",
  email: "jane@example.com",
  role: "user",
};

describe("homePathFor", () => {
  it("sends each role to its own start page", () => {
    expect(homePathFor(admin)).toBe("/projects");
    expect(homePathFor(member)).toBe("/welcome");
    expect(homePathFor(null)).toBe("/login");
  });
});

describe("isSafeInternalPath", () => {
  it("accepts in-app paths and rejects anything else", () => {
    expect(isSafeInternalPath("/projects/abc?page=2")).toBe(true);
    expect(isSafeInternalPath("//evil.example.com")).toBe(false);
    expect(isSafeInternalPath("https://evil.example.com")).toBe(false);
    expect(isSafeInternalPath(undefined)).toBe(false);
  });
});

describe("resolvePostLoginPath", () => {
  it("returns an admin to the page they came from", () => {
    expect(resolvePostLoginPath(admin, "/projects?page=2")).toBe(
      "/projects?page=2",
    );
  });

  it("falls back to home without a usable return path", () => {
    expect(resolvePostLoginPath(admin, undefined)).toBe("/projects");
    expect(resolvePostLoginPath(admin, "//evil.example.com")).toBe("/projects");
    expect(resolvePostLoginPath(admin, "/login")).toBe("/projects");
  });

  it("never sends a non-admin to admin pages", () => {
    expect(resolvePostLoginPath(member, "/projects")).toBe("/welcome");
    expect(resolvePostLoginPath(member, "/welcome")).toBe("/welcome");
  });
});
