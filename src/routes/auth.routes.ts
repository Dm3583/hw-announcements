import { Router } from "express";
import {
  register,
  login,
  refresh,
  logout,
  getMe,
} from "../controllers/auth.controller.ts";
import { validateBody } from "../middleware/validate.ts";
import { RegisterSchema, LoginSchema, RefreshSchema } from "../validators/auth.validator.ts";
import authenticate from '../middleware/authenticate.ts';
import { strictLimiter } from "../utils/ratelimits.ts";

const authRouter = Router();

authRouter.use(strictLimiter)

authRouter.post("/register", validateBody(RegisterSchema), register)

authRouter.post("/login", validateBody(LoginSchema), login);

authRouter.post("/refresh", validateBody(RefreshSchema), refresh);

authRouter.get("/me", authenticate, getMe);

authRouter.post("/logout", authenticate, logout);

export default authRouter;