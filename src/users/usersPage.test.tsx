import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import type { Role, User } from "../api/types";
import { setToken } from "../auth/tokenStorage";
import { installFakeApi, jsonBody } from "../test/fakeApi";
import { adminSession, adminUser, paginated } from "../test/fixtures";
import { renderApp } from "../test/renderApp";

const jane: User = { id: 2, name: "Jane Doe", username: "jane", role: "user" };
const bob: User = { id: 3, name: "Bob", username: "bob", role: "admin" };

function usersServer(options: { failPatch?: boolean } = {}) {
  let users: User[] = [adminUser, jane, bob];
  const patches: unknown[] = [];

  installFakeApi({
    ...adminSession(),
    "GET /users": () => ({ status: 200, data: paginated(users) }),
    "PATCH /users/2/role": (config) => {
      if (options.failPatch) {
        return {
          status: 403,
          data: { message: "This action is unauthorized." },
        };
      }
      const body = jsonBody(config) as { role: Role };
      patches.push(body);
      users = users.map((user) =>
        user.id === 2 ? { ...user, role: body.role } : user,
      );
      return {
        status: 200,
        data: { data: users.find((user) => user.id === 2) },
      };
    },
  });
  return { patches };
}

describe("users page", () => {
  beforeEach(() => localStorage.clear());

  it("lists users and gives no role control for your own account", async () => {
    usersServer();
    renderApp("/users");

    expect(
      await screen.findByRole("combobox", { name: "Role for jane" }),
    ).toHaveValue("user");
    expect(screen.getByRole("combobox", { name: "Role for bob" })).toHaveValue(
      "admin",
    );
    expect(
      screen.queryByRole("combobox", { name: "Role for ada" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/you can't change your own role/i),
    ).toBeInTheDocument();
  });

  it("changes a role only after confirmation", async () => {
    const { patches } = usersServer();
    renderApp("/users");
    const user = userEvent.setup();

    // Cancel: nothing is sent and the select still shows the real role.
    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Role for jane" }),
      "admin",
    );
    let dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("Make jane an admin?");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("combobox", { name: "Role for jane" })).toHaveValue(
      "user",
    );
    expect(patches).toEqual([]);

    // Confirm: the role is saved and shown.
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Role for jane" }),
      "admin",
    );
    dialog = screen.getByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Make admin" }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "Role for jane" }),
      ).toHaveValue("admin"),
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(patches).toEqual([{ role: "admin" }]);
  });

  it("words the dialog differently when removing admin rights", async () => {
    usersServer();
    renderApp("/users");

    await userEvent
      .setup()
      .selectOptions(
        await screen.findByRole("combobox", { name: "Role for bob" }),
        "user",
      );

    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      /remove admin rights from bob/i,
    );
  });

  it("keeps the dialog open and explains when the server refuses", async () => {
    usersServer({ failPatch: true });
    renderApp("/users");
    const user = userEvent.setup();

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Role for jane" }),
      "admin",
    );
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Make admin",
      }),
    );

    expect(
      await screen.findByText("You are not allowed to do that."),
    ).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("is not available to regular users", async () => {
    setToken("valid");
    installFakeApi({
      "GET /me": () => ({ status: 200, data: { data: jane } }),
    });
    renderApp("/users");

    expect(
      await screen.findByRole("heading", { name: "Not allowed" }),
    ).toBeInTheDocument();
  });
});
