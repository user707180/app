export const SLUG_MAX_LENGTH = 50;

/** /projects/new is the create page, so a project can't use "new" as its slug. */
const RESERVED_SLUGS = ["new"];

/** "My Café 2026!" -> "mycafe2026" (the API accepts letters and digits only). */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents: é -> e
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, SLUG_MAX_LENGTH);
}

/** For what the user types into the slug field: drop anything not allowed. */
export function sanitizeSlug(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, "").slice(0, SLUG_MAX_LENGTH);
}

/** Returns a message if the slug can't be used, otherwise null. */
export function validateSlug(slug: string): string | null {
  if (slug === "") return "Enter a slug (letters and digits only).";
  if (RESERVED_SLUGS.includes(slug.toLowerCase())) {
    return `"${slug}" is reserved. Please choose another slug.`;
  }
  return null;
}
