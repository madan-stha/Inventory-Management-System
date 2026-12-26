import type { ReactNode } from "react";

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
};

/** A label above a control, with its hint or error below. */
const Field = ({ id, label, hint, error, children }: FieldProps) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold">
      {label}
    </label>
    {children}
    {(error || hint) && (
      <p
        id={`${id}-message`}
        className={`mt-1.5 text-xs ${
          error ? "font-medium text-danger" : "text-muted"
        }`}
      >
        {error ?? hint}
      </p>
    )}
  </div>
);

/** Shared look for inputs, selects and textareas. 16px on phones stops iOS zooming. */
export const inputClass = (hasError = false) =>
  `block min-h-10 w-full rounded-control border bg-surface px-3 text-base text-ink placeholder:text-faint sm:text-sm ${
    hasError ? "border-danger" : "border-line"
  }`;

/** Props that tie a control to its Field. */
export const controlProps = (id: string, error?: string, hint?: string) => ({
  id,
  className: inputClass(Boolean(error)),
  "aria-invalid": Boolean(error),
  "aria-describedby": error || hint ? `${id}-message` : undefined,
});

/** A problem with the whole form, shown above its fields. */
export const FormError = ({ message }: { message: string }) => (
  <p
    role="alert"
    className="rounded-control bg-danger-soft px-3 py-2.5 font-medium text-danger"
  >
    {message}
  </p>
);

export default Field;
