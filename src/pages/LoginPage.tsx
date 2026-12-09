import { useState } from "react";
import { Link, Navigate } from "react-router";
import { getApiErrorInfo, type ApiErrorInfo } from "../api/errors";
import { useAuth } from "../auth/useAuth";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/Button";
import { FormAlert } from "../components/FormAlert";
import { TextField } from "../components/TextField";

export default function LoginPage() {
  const { status, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  // Already signed in (or just signed in): leave this page.
  if (status === "authenticated") return <Navigate to="/" replace />;

  async function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login({ email, password });
    } catch (caught) {
      setError(getApiErrorInfo(caught));
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fieldErrors ?? {};
  // Wrong credentials arrive as a 422 on `email`; show that under the field
  // rather than repeating it in a banner.
  const showAlert = error !== null && Object.keys(fieldErrors).length === 0;

  return (
    <AuthLayout title="Log in" subtitle="Sign in to manage your projects.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {showAlert && <FormAlert message={error.message} />}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          errors={fieldErrors.email}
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
