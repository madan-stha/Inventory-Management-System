import type { FieldErrors } from "@inventory/shared";

/** The server's error body: { message, details?: { fieldErrors } }. */
export interface ApiError {
  message: string;
  fieldErrors: FieldErrors;
}

/** Pull the server's error message and field errors out of an RTK Query error. */
export const readApiError = (
  error: unknown,
  fallback = "Something went wrong. Please try again."
): ApiError => {
  const data = (error as { data?: unknown })?.data as
    { message?: string; details?: { fieldErrors?: FieldErrors } } | undefined;
  return {
    message: data?.message ?? fallback,
    fieldErrors: data?.details?.fieldErrors ?? {},
  };
};
