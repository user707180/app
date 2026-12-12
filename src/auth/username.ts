export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
export const USERNAME_HINT =
  "3–30 characters: letters, digits and underscore. Not case-sensitive.";

/** Returns why a username can't be registered, or null if it's fine. */
export function validateUsername(username: string): string | null {
  if (username.length < USERNAME_MIN_LENGTH) {
    return `Use at least ${USERNAME_MIN_LENGTH} characters.`;
  }
  if (username.length > USERNAME_MAX_LENGTH) {
    return `Use at most ${USERNAME_MAX_LENGTH} characters.`;
  }
  if (!/^[A-Za-z0-9_]+$/.test(username)) {
    return "Use only letters, digits and underscore (no spaces or other symbols).";
  }
  return null;
}
