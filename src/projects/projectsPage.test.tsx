import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { getToken } from "../auth/tokenStorage";
import { installFakeApi } from "../test/fakeApi";
import {
  adminSession,
  makeFile,
  makeProject,
  paginated,
} from "../test/fixtures";
import { renderApp } from "../test/renderApp";

describe("projects list", () => {
  beforeEach(() => localStorage.clear());

  it("lists projects with slug and image count", async () => {
    installFakeApi({
      ...adminSession(),
      "GET /projects": () => ({
        status: 200,
        data: paginated([
          makeProject({
            name: "Alpha",
            url: "alpha",
            files: [makeFile(1), makeFile(2)],
          }),
        ]),
      }),
    });
    renderApp("/projects");

    expect(
      await screen.findByRole("link", { name: "Alpha" }),
    ).toBeInTheDocument();
    expect(screen.getByText("alpha")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("shows an empty state that leads to creating the first project", async () => {
    installFakeApi({
      ...adminSession(),
      "GET /projects": () => ({ status: 200, data: paginated([]) }),
    });
    renderApp("/projects");

    expect(await screen.findByText("No projects yet")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Create the first project" }),
    ).toBeInTheDocument();
  });

  it("pages through the projects", async () => {
    installFakeApi({
      ...adminSession(),
      "GET /projects": (config) => {
        const page =
          (config.params as { page?: number } | undefined)?.page ?? 1;
        return page === 1
          ? {
              status: 200,
              data: paginated(
                [makeProject({ id: 1, name: "Alpha", url: "alpha" })],
                1,
                2,
              ),
            }
          : {
              status: 200,
              data: paginated(
                [makeProject({ id: 2, name: "Bravo", url: "bravo" })],
                2,
                2,
              ),
            };
      },
    });
    renderApp("/projects");

    await screen.findByRole("link", { name: "Alpha" });
    await userEvent.setup().click(screen.getByRole("button", { name: "Next" }));

    expect(
      await screen.findByRole("link", { name: "Bravo" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/page 2 of 2/i)).toBeInTheDocument();
  });

  it("deletes a project only after confirmation", async () => {
    let projects = [
      makeProject({ id: 1, name: "Alpha", url: "alpha", files: [makeFile(1)] }),
      makeProject({ id: 2, name: "Bravo", url: "bravo" }),
    ];
    let deleteCalls = 0;
    installFakeApi({
      ...adminSession(),
      "GET /projects": () => ({ status: 200, data: paginated(projects) }),
      "DELETE /projects/alpha": () => {
        deleteCalls += 1;
        projects = projects.filter((project) => project.url !== "alpha");
        return { status: 204 };
      },
    });
    renderApp("/projects");
    const user = userEvent.setup();

    // Cancelling deletes nothing.
    await user.click(
      await screen.findByRole("button", { name: "Delete Alpha" }),
    );
    let dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      /permanently deletes the project and its 1 image/i,
    );
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(deleteCalls).toBe(0);

    // Confirming deletes it, and the list refreshes.
    await user.click(screen.getByRole("button", { name: "Delete Alpha" }));
    dialog = screen.getByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Delete project" }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: "Alpha" }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("link", { name: "Bravo" })).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(deleteCalls).toBe(1);
  });

  it("closes the dialog with Escape", async () => {
    installFakeApi({
      ...adminSession(),
      "GET /projects": () => ({
        status: 200,
        data: paginated([makeProject()]),
      }),
    });
    renderApp("/projects");
    const user = userEvent.setup();

    await user.click(
      await screen.findByRole("button", { name: "Delete Alpha" }),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("sends the user to login when the session expires mid-use", async () => {
    installFakeApi({
      ...adminSession(),
      "GET /projects": () => ({
        status: 401,
        data: { message: "Unauthenticated." },
      }),
    });
    renderApp("/projects");

    expect(await screen.findByText(/session has expired/i)).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });
});
