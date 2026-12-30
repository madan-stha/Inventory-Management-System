import { Router } from "express";
import { changePasswordSchema, loginSchema } from "@inventory/shared";
import {
  changePassword,
  getCurrentUser,
  getSignInOptions,
  logIn,
  logOut,
  openDemo,
} from "../controllers/authController";
import { requireUser } from "../middleware/auth";
import { validate } from "../middleware/validate";

const router = Router();

router.get("/options", getSignInOptions);
router.post("/demo", openDemo);
router.post("/login", validate({ body: loginSchema }), logIn);
router.post("/logout", logOut);
router.get("/me", requireUser, getCurrentUser);
router.post(
  "/password",
  requireUser,
  validate({ body: changePasswordSchema }),
  changePassword
);

export default router;
