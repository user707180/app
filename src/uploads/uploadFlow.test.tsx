import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import type { FakeHandler } from "../test/fakeApi";
import { installFakeApi } from "../test/fakeApi";
import { adminSession, makeFile, makeProject } from "../test/fixtures";
import { renderApp } from "../test/renderApp";
import { MAX_FILE_BYTES } from "./validation";

const image = (name: string) => new File(["x"], name, { type: "image/jpeg" });

/** A fake API that remembers uploaded files, like the real one. */
function serverWithUploads(failFirstUpload = false) {
  let files: ReturnType<typeof makeFile>[] = [];
  let nextId = 100;
  let attempts = 0;
  const uploads: string[] = [];

  const upload: FakeHandler = (config) => {
    attempts += 1;
    if (failFirstUpload && attempts === 1) {
      return {
        status: 422,
        data: {
          message: "The given data was invalid.",
          errors: { file: ["The file failed to upload."] },
        },
      };
    }
    const form = config.data as FormData;
    const position = Number(String(form.get("position")));
    const sent = form.get("file");
    const name = sent instanceof File ? sent.name : "unknown.jpg";
    const saved = { ...makeFile(nextId++, position), original_name: name };
    files = [...files, saved];
    uploads.push(`${name}@${position}`);
    return { status: 201, data: { data: saved } };
  };

  installFakeApi({
    ...adminSession(),
    "GET /projects/alpha": () => ({
      status: 200,
      data: { data: makeProject({ files }) },
    }),
    "POST /projects/alpha/files": upload,
  });
  return { uploads };
}

describe("uploading images", () => {
  beforeEach(() => localStorage.clear());

  it("uploads a batch into the next free slots", async () => {
    const { uploads } = serverWithUploads();
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    await user.upload(await screen.findByLabelText("Choose image files"), [
      image("a.jpg"),
      image("b.jpg"),
    ]);
    expect(screen.getByText("Ready to upload (2)")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Upload 0 images" }),
    ).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Fill free slots" }));
    expect(
      screen.getByRole("button", { name: /^Slot 1: a\.jpg, pending upload/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Slot 2: b\.jpg, pending upload/ }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Upload 2 images" }));

    // The images land in their slots and the tray empties.
    expect(
      await screen.findByRole("button", { name: "Slot 1: a.jpg" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Slot 2: b.jpg" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText(/ready to upload/i)).not.toBeInTheDocument(),
    );
    expect([...uploads].sort()).toEqual(["a.jpg@1", "b.jpg@2"]);
  });

  it("places a selected image into a clicked slot", async () => {
    const { uploads } = serverWithUploads();
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    await user.upload(await screen.findByLabelText("Choose image files"), [
      image("a.jpg"),
    ]);
    await user.click(
      screen.getByRole("button", { name: "a.jpg, No slot yet" }),
    );
    expect(
      screen.getByRole("button", { name: "a.jpg, No slot yet" }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: /^Slot 5, empty/ }));
    expect(
      screen.getByRole("button", { name: /^Slot 5: a\.jpg, pending upload/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "a.jpg, Slot 5" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Upload 1 image" }));
    expect(
      await screen.findByRole("button", { name: "Slot 5: a.jpg" }),
    ).toBeInTheDocument();
    expect(uploads).toEqual(["a.jpg@5"]);
  });

  it("takes an image back out of a slot when its pending tile is clicked", async () => {
    serverWithUploads();
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    await user.upload(await screen.findByLabelText("Choose image files"), [
      image("a.jpg"),
    ]);
    await user.click(screen.getByRole("button", { name: "Fill free slots" }));
    await user.click(
      screen.getByRole("button", { name: /^Slot 1: a\.jpg, pending upload/ }),
    );

    expect(
      screen.getByRole("button", { name: "a.jpg, No slot yet" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Slot 1, empty/ }),
    ).toBeInTheDocument();
  });

  it("stages a file picked from a specific empty slot", async () => {
    serverWithUploads();
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    await user.click(
      await screen.findByRole("button", { name: /^Slot 3, empty/ }),
    );
    await user.upload(
      screen.getByLabelText("Choose an image for a slot"),
      image("c.jpg"),
    );

    expect(
      screen.getByRole("button", { name: /^Slot 3: c\.jpg, pending upload/ }),
    ).toBeInTheDocument();
  });

  it("grows the grid to show a slot on a slide that isn't visible yet", async () => {
    serverWithUploads();
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    // Slide 1 is full of uploads, so the next free slot is 13, on slide 2.
    installFakeApi({
      ...adminSession(),
      "GET /projects/alpha": () => ({
        status: 200,
        data: {
          data: makeProject({
            files: Array.from({ length: 12 }, (_, index) =>
              makeFile(index + 1, index + 1),
            ),
          }),
        },
      }),
    });
    renderApp("/projects/alpha");
    await user.upload(await screen.findByLabelText("Choose image files"), [
      image("a.jpg"),
    ]);
    await user.click(screen.getByRole("button", { name: "Fill free slots" }));

    expect(
      await screen.findAllByRole("heading", {
        name: /^slide 2 · slots 13–24/i,
      }),
    ).not.toHaveLength(0);
    expect(
      screen.getAllByRole("button", {
        name: /^Slot 13: a\.jpg, pending upload/,
      }),
    ).not.toHaveLength(0);
  });

  it("lists rejected files with the reason and stages nothing", async () => {
    serverWithUploads();
    renderApp("/projects/alpha");
    // applyAccept: false lets us send a wrong type, like dropping it onto the page would.
    const user = userEvent.setup({ applyAccept: false });

    const tooBig = new File([new Uint8Array(MAX_FILE_BYTES + 1)], "big.jpg", {
      type: "image/jpeg",
    });
    const notAnImage = new File(["hello"], "notes.txt", { type: "text/plain" });
    await user.upload(await screen.findByLabelText("Choose image files"), [
      notAnImage,
      tooBig,
    ]);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("2 files weren't added");
    expect(alert).toHaveTextContent("notes.txt");
    expect(alert).toHaveTextContent(/only jpg, png, gif and webp/i);
    expect(alert).toHaveTextContent("big.jpg");
    expect(alert).toHaveTextContent(/larger than 5 mb/i);
    expect(screen.queryByText(/ready to upload/i)).not.toBeInTheDocument();
  });

  it("ignores the same file added twice", async () => {
    serverWithUploads();
    renderApp("/projects/alpha");
    const user = userEvent.setup();
    const file = image("a.jpg");
    const input = await screen.findByLabelText("Choose image files");

    await user.upload(input, file);
    await user.upload(input, file);

    expect(screen.getByText("Ready to upload (1)")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/already in the list/i);
  });

  it("accepts files dropped onto the panel", async () => {
    serverWithUploads();
    renderApp("/projects/alpha");

    const dropzone = (await screen.findByText(/drop images here/i)).closest(
      "div",
    );
    expect(dropzone).not.toBeNull();
    fireEvent.drop(dropzone as HTMLElement, {
      dataTransfer: { files: [image("dropped.jpg")], types: ["Files"] },
    });

    expect(await screen.findByText("Ready to upload (1)")).toBeInTheDocument();
  });

  it("shows a failure on the image and succeeds on retry", async () => {
    const { uploads } = serverWithUploads(true);
    renderApp("/projects/alpha");
    const user = userEvent.setup();

    await user.upload(await screen.findByLabelText("Choose image files"), [
      image("a.jpg"),
    ]);
    await user.click(screen.getByRole("button", { name: "Fill free slots" }));
    await user.click(screen.getByRole("button", { name: "Upload 1 image" }));

    expect(
      await screen.findByText("The file failed to upload."),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 failed/i)).toBeInTheDocument();
    expect(uploads).toEqual([]);

    await user.click(screen.getByRole("button", { name: "Upload 1 image" }));

    expect(
      await screen.findByRole("button", { name: "Slot 1: a.jpg" }),
    ).toBeInTheDocument();
    expect(uploads).toEqual(["a.jpg@1"]);
  });
});
