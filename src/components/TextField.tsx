import { useId, type InputHTMLAttributes } from "react";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** Validation messages for this field (e.g. from a 422 response). */
  errors?: string[];
}

export function TextField({
  label,
  errors,
  id,
  className = "",
  ...rest
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(errors?.length);

  return (
    <div>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
        className={`block w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm transition-colors outline-none focus:border-neutral-900 aria-[invalid=true]:border-red-500 dark:border-neutral-700 dark:focus:border-white ${className}`}
        {...rest}
      />
      {hasError && (
        <p id={errorId} className="mt-1 text-sm text-red-600 dark:text-red-400">
          {errors?.join(" ")}
        </p>
      )}
    </div>
  );
}
