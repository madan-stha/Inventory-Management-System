import type { ChangePasswordInput, LoginInput } from "@inventory/shared";
import { asyncHandler } from "../lib/asyncHandler";
import {
  clearSessionCookie,
  currentUser,
  sessionToken,
  setSessionCookie,
} from "../middleware/auth";
import * as authService from "../services/authService";

export const logIn = asyncHandler(async (req, res) => {
  const { token, user } = await authService.logIn(req.body as LoginInput);
  setSessionCookie(req, res, token);
  res.json(user);
});

export const logOut = asyncHandler(async (req, res) => {
  const token = sessionToken(req);
  if (token) await authService.logOut(token);
  clearSessionCookie(req, res);
  res.status(204).end();
});

export const getCurrentUser = asyncHandler(async (_req, res) => {
  res.json(currentUser(res));
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body as ChangePasswordInput;
  await authService.changePassword(
    currentUser(res).userId,
    currentPassword,
    newPassword,
    sessionToken(req)!
  );
  res.status(204).end();
});
