import { useState } from "react";
import { useAuth } from "../auth/useAuth";
import { Button } from "./Button";

export function LogoutButton({
  variant = "secondary",
}: {
  variant?: "primary" | "secondary";
}) {
  const { logout } = useAuth();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    await logout(); // never throws; afterwards the guards move us to /login
  }

  return (
    <Button variant={variant} isLoading={pending} onClick={handleClick}>
      Log out
    </Button>
  );
}
