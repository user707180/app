import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { installFakeApi, jsonBody } from "../test/fakeApi";
import { adminSession, makeProject, paginated } from "../test/fixtures";
import { renderApp } from "../test/renderApp";

const listHandler = {
  "GET /projects": () => ({ status: 200, data: paginated([]) }),
};

describe("create project", () => {
  beforeEach(() => localStorage.clear());

  it("fills the slug from the name until the slug is edited by hand", async () => {
    installFakeApi({ ...adminSession() });
    renderApp("/projects/new");
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText("Name"), "My Café 2026!");
    expect(screen.getByLabelText("Slug")).toHaveValue("mycafe2026");

    // Typing in the slug field takes over from the name.
    await user.clear(screen.getByLabelText("Slug"));
    await user.type(screen.getByLabelText("Slug"), "custom");
    await user.type(screen.getByLabelText("Name"), " more");
    expect(screen.getByLabelText("Slug")).toHaveValue("custom");
  });

  it("strips characters the API would reject while typing a slug", async () => {
    installFakeApi({ ...adminSession() });
    renderApp("/projects/new");

    await userEvent
      .setup()
      .type(await screen.findByLabelText("Slug"), "my-slug 1");
    expect(screen.getByLabelText("Slug")).toHaveValue("myslug1");
  });

  it("creates the project and opens it", async () => {
    const created = makeProject({
      id: 5,
      name: "My Project",
      url: "myproject",
    });
    const bodies: unknown[] = [];
    installFakeApi({
      ...adminSession(),
      ...listHandler,
      "POST /projects": (config) => {
        bodies.push(jsonBody(config));
        return { status: 201, data: { data: created } };
      },
      "GET /projects/myproject": () => ({
        status: 200,
        data: { data: created },
      }),
    });
    renderApp("/projects/new");
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText("Name"), "My Project");
    await user.click(screen.getByRole("button", { name: "Create project" }));

    expect(
      await screen.findByRole("heading", { name: "My Project" }),
    ).toBeInTheDocument();
    expect(bodies).toEqual([
      { name: "My Project", description: null, url: "myproject" },
    ]);
  });

  it("shows a taken slug under the slug field", async () => {
    const message = "The url has already been taken.";
    installFakeApi({
      ...adminSession(),
      "POST /projects": () => ({
        status: 422,
        data: { message, errors: { url: [message] } },
      }),
    });
    renderApp("/projects/new");
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText("Name"), "Taken");
    await user.click(screen.getByRole("button", { name: "Create project" }));

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it("blocks the reserved slug without calling the API", async () => {
    let posts = 0;
    installFakeApi({
      ...adminSession(),
      "POST /projects": () => {
        posts += 1;
        return { status: 201, data: { data: makeProject() } };
      },
    });
    renderApp("/projects/new");
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText("Name"), "New");
    await user.click(screen.getByRole("button", { name: "Create project" }));

    expect(await screen.findByText(/reserved/i)).toBeInTheDocument();
    expect(posts).toBe(0);
  });
});

describe("edit project", () => {
  beforeEach(() => localStorage.clear());

  it("keeps Save disabled until something changes", async () => {
    installFakeApi({
      ...adminSession(),
      "GET /projects/alpha": () => ({
        status: 200,
        data: { data: makeProject() },
      }),
    });
    renderApp("/projects/alpha/edit");

    expect(await screen.findByLabelText("Name")).toHaveValue("Alpha");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    // The slug warning is always visible when editing.
    expect(screen.getByText(/may stop working/i)).toBeInTheDocument();
  });

  it("sends only the changed fields", async () => {
    let current = makeProject({
      name: "Alpha",
      url: "alpha",
      description: "Old text",
    });
    const bodies: unknown[] = [];
    installFakeApi({
      ...adminSession(),
      ...listHandler,
      "GET /projects/alpha": () => ({ status: 200, data: { data: current } }),
      "PATCH /projects/alpha": (config) => {
        bodies.push(jsonBody(config));
        current = { ...current, name: "Alpha Two" };
        return { status: 200, data: { data: current } };
      },
    });
    renderApp("/projects/alpha/edit");
    const user = userEvent.setup();

    const name = await screen.findByLabelText("Name");
    await user.clear(name);
    await user.type(name, "Alpha Two");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByRole("heading", { name: "Alpha Two" }),
    ).toBeInTheDocument();
    expect(bodies).toEqual([{ name: "Alpha Two" }]);
  });

  it("moves to the new address when the slug changes", async () => {
    let current = makeProject({ name: "Alpha", url: "alpha" });
    installFakeApi({
      ...adminSession(),
      ...listHandler,
      "GET /projects/alpha": () => ({ status: 200, data: { data: current } }),
      "GET /projects/beta": () => ({ status: 200, data: { data: current } }),
      "PATCH /projects/alpha": () => {
        current = { ...current, url: "beta" };
        return { status: 200, data: { data: current } };
      },
    });
    renderApp("/projects/alpha/edit");
    const user = userEvent.setup();

    const slug = await screen.findByLabelText("Slug");
    await user.clear(slug);
    await user.type(slug, "beta");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    // The detail page shows the new slug, not a "not found" for the old one.
    expect(await screen.findByText("beta")).toBeInTheDocument();
    expect(screen.queryByText(/project not found/i)).not.toBeInTheDocument();
  });
});

describe("project detail", () => {
  beforeEach(() => localStorage.clear());

  it("shows a not-found message for an unknown project", async () => {
    installFakeApi({
      ...adminSession(),
      "GET /projects/ghost": () => ({
        status: 404,
        data: { message: "Not found." },
      }),
    });
    renderApp("/projects/ghost");

    expect(await screen.findByText("Project not found")).toBeInTheDocument();
  });
});
