import { useState, type FormEvent } from "react";
import {
  createUserSchema,
  roleDescriptions,
  roleLabels,
  roles,
  toFieldErrors,
  updateUserSchema,
  type FieldErrors,
  type ManagedUser,
  type Role,
} from "@inventory/shared";
import Button from "@/app/(components)/Button";
import Dialog, { DialogBody, DialogFooter } from "@/app/(components)/Dialog";
import Field, { controlProps, FormError } from "@/app/(components)/Field";
import { readApiError } from "@/lib/apiError";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { useCreateUserMutation, useUpdateUserMutation } from "@/state/api";

type UserFormDialogProps = {
  /** Edit this user; without it the form adds a new one. */
  user?: ManagedUser;
  onClose: () => void;
};

const UserFormDialog = ({ user, onClose }: UserFormDialogProps) => {
  const isSelf = useCurrentUser()?.userId === user?.userId;
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<Role>(user?.role ?? "STAFF");
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [createUser, createState] = useCreateUserMutation();
  const [updateUser, updateState] = useUpdateUserMutation();
  const isSaving = createState.isLoading || updateState.isLoading;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    let save: () => Promise<unknown>;
    if (user) {
      const parsed = updateUserSchema.safeParse({
        name,
        email,
        ...(!isSelf && { role, isActive, password: password || undefined }),
      });
      if (!parsed.success) {
        return setFieldErrors(toFieldErrors(parsed.error.issues));
      }
      save = () =>
        updateUser({ userId: user.userId, changes: parsed.data }).unwrap();
    } else {
      const parsed = createUserSchema.safeParse({
        name,
        email,
        role,
        password,
      });
      if (!parsed.success) {
        return setFieldErrors(toFieldErrors(parsed.error.issues));
      }
      save = () => createUser(parsed.data).unwrap();
    }
    setFieldErrors({});
    try {
      await save();
      onClose();
    } catch (error) {
      const apiError = readApiError(error);
      setFieldErrors(apiError.fieldErrors);
      setFormError(apiError.message);
    }
  };

  const error = (field: string) => fieldErrors[field]?.[0];
  const passwordHint = user
    ? user.hasPassword
      ? "Leave blank to keep it. A new one signs them out."
      : "They can't sign in until you set one."
    : "At least 8 characters. Give it to them yourself; they can change it in Settings.";

  return (
    <Dialog title={user ? "Edit user" : "New user"} onClose={onClose}>
      <form
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col"
        noValidate
      >
        <DialogBody>
          {formError && <FormError message={formError} />}
          <Field id="name" label="Name" error={error("name")}>
            <input
              type="text"
              autoComplete="off"
              data-autofocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              {...controlProps("name", error("name"))}
            />
          </Field>
          <Field id="email" label="Email" error={error("email")}>
            <input
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              {...controlProps("email", error("email"))}
            />
          </Field>
          {isSelf ? (
            <p className="text-muted">
              You can&apos;t change your own role. Your password is in Settings.
            </p>
          ) : (
            <>
              <Field
                id="role"
                label="Role"
                hint={roleDescriptions[role]}
                error={error("role")}
              >
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  {...controlProps(
                    "role",
                    error("role"),
                    roleDescriptions[role]
                  )}
                >
                  {roles.map((value) => (
                    <option key={value} value={value}>
                      {roleLabels[value]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                id="password"
                label={user ? "New password (optional)" : "Password"}
                hint={passwordHint}
                error={error("password")}
              >
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  {...controlProps("password", error("password"), passwordHint)}
                />
              </Field>
              {user && (
                <label className="flex min-h-10 items-center gap-2.5 font-medium">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-brand"
                  />
                  Active: can sign in
                </label>
              )}
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? "Saving..." : user ? "Save changes" : "Add user"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default UserFormDialog;
