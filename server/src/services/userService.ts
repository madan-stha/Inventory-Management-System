import { randomUUID } from "crypto";
import {
  createUserSchema,
  type CreateUserInput,
  type ManagedUser,
  type UpdateUserInput,
} from "@inventory/shared";
import { HttpError } from "../lib/httpError";
import { hashPassword } from "../lib/password";
import { prisma } from "../lib/prisma";
import { publicUser } from "./authService";

const managedUser = { ...publicUser, passwordHash: true } as const;

const toManagedUser = ({
  passwordHash,
  ...user
}: Omit<ManagedUser, "hasPassword"> & {
  passwordHash: string | null;
}): ManagedUser => ({ ...user, hasPassword: passwordHash !== null });

export async function listUsers(): Promise<ManagedUser[]> {
  const users = await prisma.users.findMany({
    select: managedUser,
    orderBy: [{ name: "asc" }, { userId: "asc" }],
  });
  return users.map(toManagedUser);
}

export async function createUser({ password, ...fields }: CreateUserInput) {
  const user = await prisma.users.create({
    data: {
      ...fields,
      userId: randomUUID(),
      passwordHash: await hashPassword(password),
    },
    select: managedUser,
  });
  return toManagedUser(user);
}

export async function updateUser(
  userId: string,
  { password, ...fields }: UpdateUserInput,
  adminId: string
) {
  // Admins can't lock themselves out, so there is always one left.
  if (
    userId === adminId &&
    (fields.isActive === false || (fields.role && fields.role !== "ADMIN"))
  ) {
    throw new HttpError(
      409,
      "You can't remove your own admin access. Ask another admin."
    );
  }

  const user = await prisma.users.update({
    where: { userId },
    data: {
      ...fields,
      ...(password && { passwordHash: await hashPassword(password) }),
      // A new password or a deactivated account ends every open session.
      ...((password || fields.isActive === false) &&
        userId !== adminId && { sessions: { deleteMany: {} } }),
    },
    select: managedUser,
  });
  return toManagedUser(user);
}

/**
 * Creates the first admin from ADMIN_EMAIL and ADMIN_PASSWORD, so someone can
 * sign in. Does nothing once an admin who can sign in exists: changing the
 * variables later doesn't change the account.
 */
export async function ensureAdmin() {
  const admins = await prisma.users.count({
    where: { role: "ADMIN", isActive: true, passwordHash: { not: null } },
  });
  if (admins > 0) return;

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.warn(
      "No admin account yet. Set ADMIN_EMAIL and ADMIN_PASSWORD and restart."
    );
    return;
  }
  const { email, password, name, role } = createUserSchema.parse({
    name: "Admin",
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role: "ADMIN",
  });
  const access = {
    role,
    isActive: true,
    passwordHash: await hashPassword(password),
  };
  await prisma.users.upsert({
    where: { email },
    create: { userId: randomUUID(), name, email, ...access },
    update: access,
  });
  console.info("Created the first admin account.");
}
