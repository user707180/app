import { Link } from "react-router";
import { AuthLayout } from "../components/AuthLayout";
import { LogoutButton } from "../components/LogoutButton";

/** Also reusable for API 403 responses in later stages. */
export default function NotAllowedPage() {
  return (
    <AuthLayout
      title="Not allowed"
      subtitle="Your account doesn't have access to this page."
    >
      <div className="flex items-center gap-4">
        <Link to="/" className="text-sm font-medium underline">
          Go back
        </Link>
        <LogoutButton />
      </div>
    </AuthLayout>
  );
}
