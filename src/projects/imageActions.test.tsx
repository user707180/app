import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import type { ProjectFile } from "../api/types";
import { installFakeApi, jsonBody, type FakeHandler } from "../test/fakeApi";
import { adminSession, makeFile, makeProject } from "../test/fixtures";
import { renderApp } from "../test/renderApp";

const image = (name: string, type = "image/jpeg") =>
  new File(["x"], name, { type });

/** A fake API that remembers moves, uploads and deletions, like the real one. */
function fileServer(
  initial: ProjectFile[],
  options: { failPatch?: boolean; failDelete?: boolean } = {},
) {
  let files = [...initial];
  let nextId = 100;
  const calls: string[] = [];

  const handlers: Record<string, FakeHandler> = {
    ...adminSession(),
    "GET /projects/alpha": () => ({
      status: 200,
      data: { data: makeProject({ files }) },
    }),
    "POST /projects/alpha/files": (config) => {
      const form = config.data as FormData;
      const position = Number(String(form.get("position")));
      const sent = form.get("file");
      const name = sent instanceof File ? sent.name : "unknown.jpg";
      const saved = { ...makeFile(nextId++, position), original_name: name };
      files = [...files, saved];
      calls.push(`POST ${name}@${position}`);
      return { status: 201, data: { data: saved } };
    },
  };

  for (const file of initial) {
    handlers[`PATCH /projects/alpha/files/${file.id}`] = (config) => {
      if (options.failPatch) {
        return {
          status: 422,
          data: {
            message: "Invalid.",
            errors: { position: ["The position is not allowed."] },
          },
        };
      }
      const { position } = jsonBody(config) as { position: number };
      calls.push(`PATCH ${file.id} -> ${position}`);
      files = files.map((entry) =>
        entry.id === file.id ? { ...entry, position } : entry,
      );
      return {
        status: 200,
        data: { data: files.find((entry) => entry.id === file.id) },
      };
    };
    handlers[`DELETE /projects/alpha/files/${file.id}`] = () => {
      if (options.failDelete) return { status: 500, data: { message: "Boom" } };
      calls.push(`DELETE ${file.id}`);
      files = files.filter((entry) => entry.id !== file.id);
      return { status: 204 };
    };
  }

  installFakeApi(handlers);
  return { calls };
}

async function openImage(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) {
  await user.click(await screen.findByRole("button", { name }));
  return screen.getByRole("dialog");
}

describe("managing uploaded images", () => {
  beforeEach(() => localStorage.clear());

  it("moves an image to an empty slot from the viewer", async () => {
    const { calls } = fileServer([makeFile(1, 1)]);
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    const dialog = await openImage(user, "Slot 1: photo1.jpg");
    await user.type(within(dialog).getByLabelText("Move to slot"), "5");
    await user.click(within(dialog).getByRole("button", { name: "Move" }));

    expect(
      await screen.findByRole("button", { name: "Slot 5: photo1.jpg" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveTextContent("Slot 5"); // the viewer stays open
    expect(calls).toEqual(["PATCH 1 -> 5"]);
  });

  it("swaps two images and says so beforehand", async () => {
    const { calls } = fileServer([makeFile(1, 1), makeFile(2, 2)]);
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    const dialog = await openImage(user, "Slot 1: photo1.jpg");
    await user.type(within(dialog).getByLabelText("Move to slot"), "2");
    expect(
      within(dialog).getByText(/slot 2 already has an image/i),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Move" }));

    expect(
      await screen.findByRole("button", { name: "Slot 2: photo1.jpg" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Slot 1: photo2.jpg" }),
    ).toBeInTheDocument();
    expect(calls).toEqual(["PATCH 1 -> 2", "PATCH 2 -> 1"]);
  });

  it("makes an image the preview", async () => {
    const { calls } = fileServer([makeFile(1, 3)]);
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    const dialog = await openImage(user, "Slot 3: photo1.jpg");
    await user.click(
      within(dialog).getByRole("button", { name: "Make preview" }),
    );

    expect(
      await screen.findByRole("button", { name: "Preview: photo1.jpg" }),
    ).toBeInTheDocument();
    expect(calls).toEqual(["PATCH 1 -> 0"]);
  });

  it("puts the image back and explains when a move is refused", async () => {
    fileServer([makeFile(1, 1)], { failPatch: true });
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    const dialog = await openImage(user, "Slot 1: photo1.jpg");
    await user.type(within(dialog).getByLabelText("Move to slot"), "5");
    await user.click(within(dialog).getByRole("button", { name: "Move" }));

    expect(
      await within(dialog).findByText("The position is not allowed."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Slot 1: photo1.jpg" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Slot 5: photo1.jpg" }),
    ).not.toBeInTheDocument();
  });

  it("explains an impossible slot number instead of sending it", async () => {
    const { calls } = fileServer([makeFile(1, 1)]);
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    const dialog = await openImage(user, "Slot 1: photo1.jpg");
    await user.type(within(dialog).getByLabelText("Move to slot"), "1");
    expect(
      within(dialog).getByText(/already in that slot/i),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Move" })).toBeDisabled();
    expect(calls).toEqual([]);
  });

  it("deletes an image only after confirmation", async () => {
    const { calls } = fileServer([makeFile(1, 1)]);
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    const dialog = await openImage(user, "Slot 1: photo1.jpg");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    // Cancel: nothing happens.
    let confirm = screen.getByRole("alertdialog");
    expect(confirm).toHaveTextContent(
      /permanently deletes the image from slot 1/i,
    );
    await user.click(within(confirm).getByRole("button", { name: "Cancel" }));
    expect(calls).toEqual([]);

    // Confirm: gone, and the viewer closes with it.
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete",
      }),
    );
    confirm = screen.getByRole("alertdialog");
    await user.click(
      within(confirm).getByRole("button", { name: "Delete image" }),
    );

    expect(
      await screen.findByRole("button", { name: /^Slot 1, empty/ }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(calls).toEqual(["DELETE 1"]);
  });

  it("replaces an image: uploads the new one first, then deletes the old", async () => {
    const { calls } = fileServer([makeFile(1, 3)]);
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    const dialog = await openImage(user, "Slot 3: photo1.jpg");
    await user.upload(
      within(dialog).getByLabelText("Choose a replacement image"),
      image("new.jpg"),
    );

    expect(
      await screen.findByRole("button", { name: "Slot 3: new.jpg" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Slot 3: photo1.jpg" }),
    ).not.toBeInTheDocument();
    // The viewer follows the replacement instead of closing.
    expect(
      await screen.findByRole("heading", { name: "new.jpg" }),
    ).toBeInTheDocument();
    expect(calls).toEqual(["POST new.jpg@3", "DELETE 1"]);
  });

  it("keeps both images and says so when the old one can't be deleted", async () => {
    fileServer([makeFile(1, 3)], { failDelete: true });
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    const dialog = await openImage(user, "Slot 3: photo1.jpg");
    await user.upload(
      within(dialog).getByLabelText("Choose a replacement image"),
      image("new.jpg"),
    );

    expect(
      await within(dialog).findByText(/old one could not be removed/i),
    ).toBeInTheDocument();
    expect(await screen.findByText("2 images")).toBeInTheDocument(); // nothing is lost
  });

  it("refuses a replacement of the wrong type without uploading", async () => {
    const { calls } = fileServer([makeFile(1, 3)]);
    renderApp("/projects/alpha");
    // applyAccept: false lets us send a wrong type, like dropping it would.
    const user = userEvent.setup({ applyAccept: false });

    const dialog = await openImage(user, "Slot 3: photo1.jpg");
    await user.upload(
      within(dialog).getByLabelText("Choose a replacement image"),
      image("notes.txt", "text/plain"),
    );

    expect(
      await within(dialog).findByText(/only jpg, png, gif and webp/i),
    ).toBeInTheDocument();
    expect(calls).toEqual([]);
  });
});
