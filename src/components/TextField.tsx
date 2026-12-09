import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { inputClasses } from "./fieldStyles";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** Validation messages for this field (e.g. from a 422 response). */
  errors?: string[];
  /** Help text under the field; screen readers announce it with the field. */
  hint?: ReactNode;
}

export function TextField({
  label,
  errors,
  hint,
  id,
  className = "",
  ...rest
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(errors?.length);
  const describedBy =
    [hint ? hintId : null, hasError ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        className={`${inputClasses} ${className}`}
        {...rest}
      />
      {hint && (
        <p
          id={hintId}
          className="mt-1 text-xs text-neutral-500 dark:text-neutral-400"
        >
          {hint}
        </p>
      )}
      {hasError && (
        <p id={errorId} className="mt-1 text-sm text-red-600 dark:text-red-400">
          {errors?.join(" ")}
        </p>
      )}
    </div>
  );
}
