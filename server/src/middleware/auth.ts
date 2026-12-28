import type { CookieOptions, Request, RequestHandler, Response } from "express";
import { hasRole, type Role, type User } from "@inventory/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { HttpError } from "../lib/httpError";
import { findSessionUser, SESSION_DAYS } from "../services/authService";

const COOKIE = "rootstock_session";

const cookieOptions = (req: Request): CookieOptions => ({
  httpOnly: true, // page scripts can't read it
  sameSite: "lax", // not sent with requests other sites make
  secure: req.secure,
  path: "/",
});

export const setSessionCookie = (req: Request, res: Response, token: string) =>
  res.cookie(COOKIE, token, {
    ...cookieOptions(req),
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });

export const clearSessionCookie = (req: Request, res: Response) =>
  res.clearCookie(COOKIE, cookieOptions(req));

/** The token from the session cookie. It's URL-safe, so needs no decoding. */
export const sessionToken = (req: Request) =>
  req.headers.cookie
    ?.split(";")
    .map((pair) => pair.trim().split("="))
    .find(([name]) => name === COOKIE)?.[1];

/** Only continue for a signed-in user. */
export const requireUser: RequestHandler = asyncHandler(
  async (req, res, next) => {
    const token = sessionToken(req);
    const user = token ? await findSessionUser(token) : null;
    if (!user) throw new HttpError(401, "Sign in to continue");
    res.locals.user = user;
    next();
  }
);

/** The signed-in user. Only for routes behind requireUser. */
export const currentUser = (res: Response) => res.locals.user as User;

export const requireRole =
  (minimum: Role): RequestHandler =>
  (_req, res, next) =>
    next(
      hasRole(currentUser(res).role, minimum)
        ? undefined
        : new HttpError(403, "Your role doesn't allow this")
    );
