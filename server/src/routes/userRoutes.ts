import { Router } from "express";
import { createUserSchema, updateUserSchema } from "@inventory/shared";
import {
  createUser,
  getUsers,
  updateUser,
} from "../controllers/userController";
import { requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";

const router = Router();

router.use(requireRole("ADMIN"));
router.get("/", getUsers);
router.post("/", validate({ body: createUserSchema }), createUser);
router.patch("/:userId", validate({ body: updateUserSchema }), updateUser);

export default router;
