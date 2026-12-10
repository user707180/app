import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import type { ProjectFile } from "../api/types";
import { installFakeApi } from "../test/fakeApi";
import { adminSession, makeFile, makeProject } from "../test/fixtures";
import { renderApp } from "../test/renderApp";

function openProject(files: ProjectFile[]) {
  installFakeApi({
    ...adminSession(),
    "GET /projects/alpha": () => ({
      status: 200,
      data: { data: makeProject({ files }) },
    }),
  });
  renderApp("/projects/alpha");
}

describe("slot grid", () => {
  beforeEach(() => localStorage.clear());

  it("shows an empty project with one empty slide and an empty preview", async () => {
    openProject([]);

    expect(
      await screen.findByRole("heading", { name: /^slide 1/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("0 / 12 filled")).toBeInTheDocument();
    expect(screen.getByText("Preview, empty")).toBeInTheDocument();
  });

  it("creates the slides that hold images, with slot ranges and filled counts", async () => {
    openProject([makeFile(1, 1), makeFile(2, 14)]);

    expect(
      await screen.findByRole("heading", { name: /^slide 1 · slots 1–12/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /^slide 2 · slots 13–24/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /^slide 3/i }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText("1 / 12 filled")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Slot 14: photo2.jpg" }),
    ).toBeInTheDocument();
  });

  it("adds an empty slide with the + button", async () => {
    openProject([makeFile(1, 1)]);
    await screen.findByRole("heading", { name: /^slide 1/i });
    expect(
      screen.queryByRole("heading", { name: /^slide 2/i }),
    ).not.toBeInTheDocument();

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "+ Add slide" }));

    expect(
      screen.getByRole("heading", { name: /^slide 2 · slots 13–24/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("0 / 12 filled")).toBeInTheDocument();
  });

  it("shows preview images outside the slides", async () => {
    openProject([makeFile(1, 0)]);

    expect(
      await screen.findByRole("button", { name: "Preview: photo1.jpg" }),
    ).toBeInTheDocument();
    expect(screen.getByText("0 / 12 filled")).toBeInTheDocument(); // slide 1 is still empty
  });

  it("marks a slot that holds two images", async () => {
    openProject([makeFile(1, 3), makeFile(2, 3)]);

    expect(await screen.findByText("2 images")).toBeInTheDocument();
    expect(screen.getByText(/more than one image/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Slot 3: photo1.jpg, and 1 more in this slot",
      }),
    ).toBeInTheDocument();
  });

  it("opens the viewer, steps through images and closes with Escape", async () => {
    // Reading order: preview (photo1), slot 1 (photo2), slot 14 (photo3)
    openProject([makeFile(1, 0), makeFile(2, 1), makeFile(3, 14)]);
    const user = userEvent.setup();

    await user.click(
      await screen.findByRole("button", { name: "Slot 1: photo2.jpg" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("photo2.jpg");
    expect(dialog).toHaveTextContent("Slot 1");
    expect(dialog).toHaveTextContent("2 / 3");

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("photo3.jpg");
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("dialog")).toHaveTextContent("photo2.jpg");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
