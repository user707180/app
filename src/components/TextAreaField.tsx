import { useId, type TextareaHTMLAttributes } from "react";
import { inputClasses } from "./fieldStyles";

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  errors?: string[];
}

export function TextAreaField({
  label,
  errors,
  id,
  className = "",
  ...rest
}: TextAreaFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;
  const hasError = Boolean(errors?.length);

  return (
    <div>
      <label htmlFor={fieldId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <textarea
        id={fieldId}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
        className={`${inputClasses} ${className}`}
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
