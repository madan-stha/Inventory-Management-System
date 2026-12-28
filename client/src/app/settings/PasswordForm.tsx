import { useState, type FormEvent } from "react";
import {
  changePasswordSchema,
  toFieldErrors,
  type FieldErrors,
} from "@inventory/shared";
import Button from "@/app/(components)/Button";
import Field, { controlProps, FormError } from "@/app/(components)/Field";
import { readApiError } from "@/lib/apiError";
import { useChangePasswordMutation } from "@/state/api";

const newPasswordHint = "At least 8 characters";

const PasswordForm = () => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [changePassword, { isLoading, isSuccess }] =
    useChangePasswordMutation();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
    });
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    try {
      await changePassword(parsed.data).unwrap();
      setCurrentPassword("");
      setNewPassword("");
    } catch (error) {
      const apiError = readApiError(error);
      setFieldErrors(apiError.fieldErrors);
      if (Object.keys(apiError.fieldErrors).length === 0) {
        setFormError(apiError.message);
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-4 border-t border-line px-4 py-4"
    >
      <div>
        <h3 className="font-semibold">Change password</h3>
        <p className="mt-0.5 text-muted">
          This signs you out of every other browser.
        </p>
      </div>
      {formError && <FormError message={formError} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="currentPassword"
          label="Current password"
          error={fieldErrors.currentPassword?.[0]}
        >
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            {...controlProps(
              "currentPassword",
              fieldErrors.currentPassword?.[0]
            )}
          />
        </Field>
        <Field
          id="newPassword"
          label="New password"
          hint={newPasswordHint}
          error={fieldErrors.newPassword?.[0]}
        >
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            {...controlProps(
              "newPassword",
              fieldErrors.newPassword?.[0],
              newPasswordHint
            )}
          />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : "Change password"}
        </Button>
        <p role="status" className="text-muted">
          {isSuccess && "Password changed."}
        </p>
      </div>
    </form>
  );
};

export default PasswordForm;
