import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import type { User } from "../api/types";
import { installFakeApi } from "../test/fakeApi";
import { renderApp } from "../test/renderApp";
import { getToken, setToken } from "./tokenStorage";

const admin: User = {
  id: 1,
  name: "Ada Admin",
  email: "ada@example.com",
  role: "admin",
};
const member: User = {
  id: 2,
  name: "Jane",
  email: "jane@example.com",
  role: "user",
};

const meAs = (user: User) => () => ({ status: 200, data: { data: user } });

async function fillLogin(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Log in" }));
}

describe("auth flow", () => {
  beforeEach(() => localStorage.clear());

  it("sends a logged-out visitor from an admin page to the login page", async () => {
    installFakeApi({});
    renderApp("/projects");
    expect(
      await screen.findByRole("heading", { name: "Log in" }),
    ).toBeInTheDocument();
  });

  it("restores an admin session from the stored token", async () => {
    setToken("valid");
    installFakeApi({ "GET /me": meAs(admin) });
    renderApp("/");
    expect(
      await screen.findByRole("heading", { name: "Projects" }),
    ).toBeInTheDocument();
  });

  it("shows regular users the welcome page", async () => {
    setToken("valid");
    installFakeApi({ "GET /me": meAs(member) });
    renderApp("/");
    expect(
      await screen.findByRole("heading", { name: "Welcome, Jane" }),
    ).toBeInTheDocument();
  });

  it("blocks regular users from the admin area", async () => {
    setToken("valid");
    installFakeApi({ "GET /me": meAs(member) });
    renderApp("/projects");
    expect(
      await screen.findByRole("heading", { name: "Not allowed" }),
    ).toBeInTheDocument();
  });

  it("logs in, stores the token and lands on the right page", async () => {
    installFakeApi({
      "POST /login": () => ({
        status: 200,
        data: { user: member, token: "new-token" },
      }),
    });
    renderApp("/login");
    await fillLogin("jane@example.com", "secret123");

    expect(
      await screen.findByRole("heading", { name: "Welcome, Jane" }),
    ).toBeInTheDocument();
    expect(getToken()).toBe("new-token");
  });

  it("shows wrong-credential errors under the email field", async () => {
    const message = "These credentials do not match our records.";
    installFakeApi({
      "POST /login": () => ({
        status: 422,
        data: { message, errors: { email: [message] } },
      }),
    });
    renderApp("/login");
    await fillLogin("jane@example.com", "wrong-password");

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it("returns to the page the user was sent away from after logging in", async () => {
    installFakeApi({
      "POST /login": () => ({ status: 200, data: { user: admin, token: "t" } }),
    });
    renderApp("/projects"); // logged out: redirected to /login, remembering /projects
    await screen.findByRole("heading", { name: "Log in" });
    await fillLogin("ada@example.com", "secret123");

    expect(
      await screen.findByRole("heading", { name: "Projects" }),
    ).toBeInTheDocument();
  });

  it("logs out cleanly, without an expired-session notice", async () => {
    setToken("valid");
    installFakeApi({
      "GET /me": meAs(member),
      "POST /logout": () => ({ status: 204 }),
    });
    renderApp("/");
    await screen.findByRole("heading", { name: "Welcome, Jane" });

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Log out" }));

    expect(
      await screen.findByRole("heading", { name: "Log in" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/session has expired/i)).not.toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it("explains an expired session and clears the stored token", async () => {
    setToken("old-token");
    installFakeApi({
      "GET /me": () => ({ status: 401, data: { message: "Unauthenticated." } }),
    });
    renderApp("/projects");

    expect(await screen.findByText(/session has expired/i)).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });
});
