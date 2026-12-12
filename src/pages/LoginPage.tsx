import { useState } from "react";
import { Link, useLocation } from "react-router";
import { getApiErrorInfo, type ApiErrorInfo } from "../api/errors";
import { readExpiredFlag } from "../auth/routing";
import { useAuth } from "../auth/useAuth";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/Button";
import { FormAlert } from "../components/FormAlert";
import { TextField } from "../components/TextField";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function LoginPage() {
  useDocumentTitle("Log in");
  const { login } = useAuth();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  // Set by RequireAuth when the API rejected the user's token.
  const sessionExpired = readExpiredFlag(location.state);

  async function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      // trim(): phone keyboards often add a trailing space after autocomplete.
      // The server ignores case, so the username is sent as typed.
      // On success GuestOnly notices the new session and redirects.
      await login({ username: username.trim(), password });
    } catch (caught) {
      setError(getApiErrorInfo(caught));
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fieldErrors ?? {};
  // Wrong credentials arrive as a 422 on `username`; show that under the field
  // rather than repeating it in a banner.
  const showAlert = error !== null && Object.keys(fieldErrors).length === 0;

  return (
    <AuthLayout title="Log in" subtitle="Sign in to manage your projects.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {sessionExpired && !error && (
          <FormAlert message="Your session has expired. Please log in again." />
        )}
        {showAlert && <FormAlert message={error.message} />}
        <TextField
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          errors={fieldErrors.username}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          errors={fieldErrors.password}
        />
        <Button type="submit" isLoading={submitting} className="w-full">
          Log in
        </Button>
      </form>
      <p className="mt-6 text-sm text-neutral-500 dark:text-neutral-400">
        No account yet?{" "}
        <Link
          to="/register"
          className="font-medium text-neutral-900 underline dark:text-white"
        >
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
}
