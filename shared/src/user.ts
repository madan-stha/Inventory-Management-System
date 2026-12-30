import { z } from "zod";

/** Least to most access. Each role can do everything the ones before it can. */
export const roles = ["STAFF", "MANAGER", "ADMIN"] as const;
export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, string> = {
  STAFF: "Staff",
  MANAGER: "Manager",
  ADMIN: "Admin",
};

export const roleDescriptions: Record<Role, string> = {
  STAFF: "Views everything except users, and records stock changes",
  MANAGER: "Also adds, edits and archives products",
  ADMIN: "Also manages users",
};

export const hasRole = (role: Role, minimum: Role) =>
  roles.indexOf(role) >= roles.indexOf(minimum);

/** A user as the API returns it. Never includes anything about the password. */
export interface User {
  userId: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
}

/** The account that every visitor of the public demo shares. */
export const DEMO_USER_ID = "demo-visitor";
export const isDemoUser = (user: Pick<User, "userId">) =>
  user.userId === DEMO_USER_ID;

/** What the sign-in page can offer. */
export interface SignInOptions {
  demo: boolean;
}

/** In the admin's list of users. */
export interface ManagedUser extends User {
  /** False until an admin sets a password; they can't sign in before that. */
  hasPassword: boolean;
}

const email = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .max(200, "Email must be 200 characters or fewer")
  .pipe(z.email("Enter a valid email address"));
const name = z
  .string({ error: "Name is required" })
  .trim()
  .min(1, "Name is required")
  .max(100, "Name must be 100 characters or fewer");
const role = z.enum(roles, {
  error: `Role must be one of: ${roles.join(", ")}`,
});
export const newPasswordSchema = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(200, "Password must be 200 characters or fewer");
// Not the rules for new ones: an attempt is only ever right or wrong.
const enteredPassword = z
  .string({ error: "Password is required" })
  .min(1, "Password is required")
  .max(200, "Password must be 200 characters or fewer");

export const loginSchema = z.object({ email, password: enteredPassword });
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z.object({
  currentPassword: enteredPassword,
  newPassword: newPasswordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const createUserSchema = z.object({
  name,
  email,
  role,
  password: newPasswordSchema,
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z
  .strictObject({
    name: name.optional(),
    email: email.optional(),
    role: role.optional(),
    isActive: z.boolean({ error: "isActive must be true or false" }).optional(),
    password: newPasswordSchema.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "Nothing to update",
    when: (payload) => payload.issues.length === 0,
  });
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
