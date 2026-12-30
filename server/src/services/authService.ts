import { createHash, randomBytes } from "crypto";
import { isDemoUser, type LoginInput, type User } from "@inventory/shared";
import { isDemoOn } from "../lib/demo";
import { HttpError } from "../lib/httpError";
import {
  clearAttempts,
  countAttempt,
  minutesLocked,
} from "../lib/loginLimiter";
import { hashPassword, verifyPassword } from "../lib/password";
import { prisma } from "../lib/prisma";

export const SESSION_DAYS = 7;

/** The columns that may leave the server. */
export const publicUser = {
  userId: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
} as const;

// The database only holds a hash, so a leaked copy can't be used to sign in.
const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

// Checked when the email is unknown, so both cases take equally long and the
// answer doesn't reveal who has an account.
const unusedHash = hashPassword(randomBytes(16).toString("hex"));

export async function logIn({ email, password }: LoginInput) {
  const wait = minutesLocked(email);
  if (wait > 0) {
    throw new HttpError(
      429,
      `Too many attempts. Try again in ${wait} ${wait === 1 ? "minute" : "minutes"}.`
    );
  }
  countAttempt(email);

  const found = await prisma.users.findUnique({
    where: { email },
    select: { ...publicUser, passwordHash: true },
  });
  const isCorrect = await verifyPassword(
    password,
    found?.passwordHash ?? (await unusedHash)
  );
  if (!found?.passwordHash || !found.isActive || !isCorrect) {
    throw new HttpError(401, "Wrong email or password");
  }
  clearAttempts(email);

  const { passwordHash: _hidden, ...user } = found;
  return { token: await createSession(user.userId), user };
}

/** Start a session and return the token for its cookie. */
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.sessions.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    prisma.sessions.create({
      data: {
        tokenHash: hashToken(token),
        userId,
        expiresAt: new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000),
      },
    }),
  ]);
  return token;
}

/** The user behind a session cookie, or null if it's no longer valid. */
export async function findSessionUser(token: string): Promise<User | null> {
  const session = await prisma.sessions.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { expiresAt: true, user: { select: publicUser } },
  });
  if (!session || session.expiresAt <= new Date() || !session.user.isActive) {
    return null;
  }
  // Turning the demo off also ends the sessions already open.
  if (isDemoUser(session.user) && !isDemoOn()) return null;
  return session.user;
}

export async function logOut(token: string) {
  await prisma.sessions.deleteMany({ where: { tokenHash: hashToken(token) } });
}

/** Changes the password and signs the user out everywhere else. */
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  token: string
) {
  const { passwordHash } = await prisma.users.findUniqueOrThrow({
    where: { userId },
  });
  if (!passwordHash || !(await verifyPassword(currentPassword, passwordHash))) {
    throw new HttpError(400, "The current password is wrong", {
      fieldErrors: { currentPassword: ["This isn't your current password"] },
    });
  }
  await prisma.$transaction([
    prisma.users.update({
      where: { userId },
      data: { passwordHash: await hashPassword(newPassword) },
    }),
    prisma.sessions.deleteMany({
      where: { userId, tokenHash: { not: hashToken(token) } },
    }),
  ]);
}
