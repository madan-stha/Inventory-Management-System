import type { CreateUserInput, UpdateUserInput } from "@inventory/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { currentUser } from "../middleware/auth";
import * as userService from "../services/userService";

export const getUsers = asyncHandler(async (_req, res) => {
  res.json(await userService.listUsers());
});

export const createUser = asyncHandler(async (req, res) => {
  res
    .status(201)
    .json(await userService.createUser(req.body as CreateUserInput));
});

export const updateUser = asyncHandler(async (req, res) => {
  res.json(
    await userService.updateUser(
      String(req.params.userId),
      req.body as UpdateUserInput,
      currentUser(res).userId
    )
  );
});
