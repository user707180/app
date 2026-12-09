import { useState } from "react";
import { getApiErrorInfo, type ApiErrorInfo } from "../api/errors";
import type { ProjectInput } from "../api/types";
import { Button } from "../components/Button";
import { ButtonLink } from "../components/ButtonLink";
import { FormAlert } from "../components/FormAlert";
import { TextAreaField } from "../components/TextAreaField";
import { TextField } from "../components/TextField";
import { sanitizeSlug, SLUG_MAX_LENGTH, slugify, validateSlug } from "./slug";

interface ProjectFormProps {
  mode: "create" | "edit";
  /** Required in edit mode. */
  initial?: ProjectInput;
  submitLabel: string;
  cancelTo: string;
  /** Does the saving. Throwing (an Axios error) shows the API's messages. */
  onSubmit: (values: ProjectInput) => Promise<void>;
}

export function ProjectForm({
  mode,
  initial,
  submitLabel,
  cancelTo,
  onSubmit,
}: ProjectFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.url ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  // Create mode: the slug follows the name until the user types in the slug
  // field. Edit mode never auto-changes an existing slug.
  const [slugFollowsName, setSlugFollowsName] = useState(mode === "create");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  const values: ProjectInput = {
    name: name.trim(),
    url: slug,
    description: description.trim() === "" ? null : description.trim(),
  };

  const isDirty =
    mode === "create" ||
    initial === undefined ||
    values.name !== initial.name ||
    values.url !== initial.url ||
    values.description !== initial.description;

  function handleNameChange(next: string) {
    setName(next);
    if (slugFollowsName) setSlug(slugify(next));
  }

  function handleSlugChange(next: string) {
    const cleaned = sanitizeSlug(next);
    setSlug(cleaned);
    // Typing takes over; emptying the field hands control back to the name.
    setSlugFollowsName(cleaned === "");
  }

  async function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();

    // Cheap checks first, so the user doesn't wait for the server to be told "empty".
    const problems: Record<string, string[]> = {};
    if (values.name === "") problems.name = ["Enter a name."];
    const slugProblem = validateSlug(values.url);
    if (slugProblem) problems.url = [slugProblem];
    if (Object.keys(problems).length > 0) {
      setError({
        status: 422,
        message: "Please check the highlighted fields.",
        fieldErrors: problems,
      });
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(values); // the parent navigates away on success
    } catch (caught) {
      setError(getApiErrorInfo(caught));
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fieldErrors ?? {};
  const showAlert = error !== null && Object.keys(fieldErrors).length === 0;

  const slugHint =
    mode === "edit" ? (
      <span className="text-amber-700 dark:text-amber-400">
        Changing the slug changes this project's address. Links to it on the
        showcase site may stop working.
      </span>
    ) : (
      "Used in the project's address: letters and digits only. Changing it later may break links on the showcase site."
    );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {showAlert && <FormAlert message={error.message} />}
      <TextField
        label="Name"
        required
        maxLength={255}
        value={name}
        onChange={(event) => handleNameChange(event.target.value)}
        errors={fieldErrors.name}
      />
      <TextField
        label="Slug"
        required
        maxLength={SLUG_MAX_LENGTH}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="font-mono"
        value={slug}
        onChange={(event) => handleSlugChange(event.target.value)}
        errors={fieldErrors.url} // the API calls the slug field "url"
        hint={slugHint}
      />
      <TextAreaField
        label="Description (optional)"
        rows={4}
        maxLength={5000}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        errors={fieldErrors.description}
      />
      <div className="flex items-center gap-3">
        <Button type="submit" isLoading={submitting} disabled={!isDirty}>
          {submitLabel}
        </Button>
        <ButtonLink to={cancelTo} variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
