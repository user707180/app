import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import type { User } from "../api/types";
import { installFakeApi, jsonBody } from "../test/fakeApi";
import { renderApp } from "../test/renderApp";
import { getToken, setToken } from "./tokenStorage";

const admin: User = {
  id: 1,
  name: "Ada Admin",
  username: "ada",
  role: "admin",
};
const member: User = { id: 2, name: "Jane", username: "jane", role: "user" };

const meAs = (user: User) => () => ({ status: 200, data: { data: user } });

async function fillLogin(username: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Username"), username);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Log in" }));
}

async function fillRegister(values: {
  name: string;
  username: string;
  password: string;
}) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Name"), values.name);
  await user.type(screen.getByLabelText("Username"), values.username);
  await user.type(screen.getByLabelText("Password"), values.password);
  await user.type(screen.getByLabelText("Confirm password"), values.password);
  await user.click(screen.getByRole("button", { name: "Create account" }));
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
    installFakeApi({
      "GET /me": meAs(admin),
      "GET /projects": () => ({
        status: 200,
        data: {
          data: [],
          links: { first: null, last: null, prev: null, next: null },
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
        },
      }),
    });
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
    expect(screen.getByText(/signed in as jane/i)).toBeInTheDocument();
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
    await fillLogin("jane", "secret123");

    expect(
      await screen.findByRole("heading", { name: "Welcome, Jane" }),
    ).toBeInTheDocument();
    expect(getToken()).toBe("new-token");
  });

  it("sends the username trimmed, as typed", async () => {
    const bodies: unknown[] = [];
    installFakeApi({
      "POST /login": (config) => {
        bodies.push(jsonBody(config));
        return { status: 200, data: { user: member, token: "t" } };
      },
    });
    renderApp("/login");
    await fillLogin("  Jane ", "secret123"); // phone keyboards add trailing spaces

    await screen.findByRole("heading", { name: "Welcome, Jane" });
    expect(bodies).toEqual([{ username: "Jane", password: "secret123" }]);
  });

  it("shows wrong-credential errors under the username field", async () => {
    const message = "These credentials do not match our records.";
    installFakeApi({
      "POST /login": () => ({
        status: 422,
        data: { message, errors: { username: [message] } },
      }),
    });
    renderApp("/login");
    await fillLogin("jane", "wrong-password");

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it("tells the user to wait after too many attempts", async () => {
    installFakeApi({
      "POST /login": () => ({
        status: 429,
        data: { message: "Too Many Attempts." },
      }),
    });
    renderApp("/login");
    await fillLogin("jane", "secret123");

    expect(
      await screen.findByText(/too many attempts. please wait a minute/i),
    ).toBeInTheDocument();
  });

  it("returns to the page the user was sent away from after logging in", async () => {
    installFakeApi({
      "POST /login": () => ({ status: 200, data: { user: admin, token: "t" } }),
      "GET /projects": () => ({
        status: 200,
        data: {
          data: [],
          links: { first: null, last: null, prev: null, next: null },
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
        },
      }),
    });
    renderApp("/projects"); // logged out: redirected to /login, remembering /projects
    await screen.findByRole("heading", { name: "Log in" });
    await fillLogin("ada", "secret123");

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

  it("switches a demoted admin to the Not allowed screen after a 403", async () => {
    setToken("valid");
    let meCalls = 0;
    installFakeApi({
      // First answer: still an admin. After the 403 the role has changed.
      "GET /me": () => {
        meCalls += 1;
        return {
          status: 200,
          data: { data: meCalls === 1 ? admin : { ...admin, role: "user" } },
        };
      },
      "POST /projects": () => ({
        status: 403,
        data: { message: "This action is unauthorized." },
      }),
    });
    renderApp("/projects/new");
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText("Name"), "Alpha");
    await user.click(screen.getByRole("button", { name: "Create project" }));

    expect(
      await screen.findByRole("heading", { name: "Not allowed" }),
    ).toBeInTheDocument();
  });
});

describe("registration", () => {
  beforeEach(() => localStorage.clear());

  it("creates an account and signs the user in", async () => {
    const bodies: unknown[] = [];
    installFakeApi({
      "POST /register": (config) => {
        bodies.push(jsonBody(config));
        return { status: 201, data: { user: member, token: "fresh" } };
      },
    });
    renderApp("/register");
    await fillRegister({
      name: "Jane",
      username: "jane",
      password: "secret123",
    });

    expect(
      await screen.findByRole("heading", { name: "Welcome, Jane" }),
    ).toBeInTheDocument();
    expect(getToken()).toBe("fresh");
    expect(bodies).toEqual([
      {
        name: "Jane",
        username: "jane",
        password: "secret123",
        password_confirmation: "secret123",
      },
    ]);
  });

  it("shows a taken username under the username field", async () => {
    const message = "The username has already been taken.";
    installFakeApi({
      "POST /register": () => ({
        status: 422,
        data: { message, errors: { username: [message] } },
      }),
    });
    renderApp("/register");
    await fillRegister({
      name: "Jane",
      username: "taken",
      password: "secret123",
    });

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it("blocks an invalid username without calling the API", async () => {
    let posts = 0;
    installFakeApi({
      "POST /register": () => {
        posts += 1;
        return { status: 201, data: { user: member, token: "t" } };
      },
    });
    renderApp("/register");
    await fillRegister({
      name: "Jane",
      username: "jane doe",
      password: "secret123",
    });

    expect(
      await screen.findByText(/only letters, digits and underscore/i),
    ).toBeInTheDocument();
    expect(posts).toBe(0);
  });
});
