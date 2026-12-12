import { useState } from "react";
import { Link } from "react-router";
import { getApiErrorInfo, type ApiErrorInfo } from "../api/errors";
import { useAuth } from "../auth/useAuth";
import {
  USERNAME_HINT,
  USERNAME_MAX_LENGTH,
  validateUsername,
} from "../auth/username";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/Button";
import { FormAlert } from "../components/FormAlert";
import { TextField } from "../components/TextField";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function RegisterPage() {
  useDocumentTitle("Create account");
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  async function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();

    // Check the username here first, so the user isn't told off by the server
    // (and doesn't use up one of the 5 attempts per minute) for a typo.
    const trimmed = username.trim();
    const problem = validateUsername(trimmed);
    if (problem) {
      setError({
        status: 422,
        message: "Please check the highlighted fields.",
        fieldErrors: { username: [problem] },
      });
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      // The API logs the new user in straight away (it returns a token).
      await register({
        name: name.trim(),
        username: trimmed,
        password,
        password_confirmation: passwordConfirmation,
      });
    } catch (caught) {
      setError(getApiErrorInfo(caught));
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fieldErrors ?? {};
  const showAlert = error !== null && Object.keys(fieldErrors).length === 0;

  return (
    <AuthLayout title="Create account" subtitle="Register to get started.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {showAlert && <FormAlert message={error.message} />}
        <TextField
          label="Name"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          errors={fieldErrors.name}
        />
        <TextField
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          maxLength={USERNAME_MAX_LENGTH}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          errors={fieldErrors.username}
          hint={USERNAME_HINT}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          errors={fieldErrors.password}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={passwordConfirmation}
          onChange={(event) => setPasswordConfirmation(event.target.value)}
          errors={fieldErrors.password_confirmation}
        />
        <Button type="submit" isLoading={submitting} className="w-full">
          Create account
        </Button>
      </form>
      <p className="mt-6 text-sm text-neutral-500 dark:text-neutral-400">
        Already registered?{" "}
        <Link
          to="/login"
          className="font-medium text-neutral-900 underline dark:text-white"
        >
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
